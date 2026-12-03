import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import type { Server } from "node:http";
import express from "express";
import { Client } from "@replit/object-storage";
import { PublicWorkFileCache, type PublicWorkFile } from "./public-work-file-cache.js";
import { createPublicDocumentsRouter, createWorkAttachmentHandler } from "./public-work-documents.js";
import { createHash } from "node:crypto";
import { PublicationDataCache } from "./publication-data-cache.js";
import { logger } from "./logger.js";
import { cachePublicResponses, clearPublicResponseProcessCache, publicResponseCacheUrl } from "./public-response-cache.js";
import { PublicationCoordinator, PUBLICATION_EPOCH_OBJECT, PUBLICATION_PENDING_PREFIX, type PublicationStorage } from "./publication-cache.js";
import { isCacheablePublicPagePath, isDatabaseBackedPublicApiPath } from "./public-cache-policy.js";
import {
  beginPublicSnapshotStartupPrewarm,
  completePublicDataSnapshotStartupPrewarm,
  completePublicWorkFileSnapshotStartupPrewarm,
} from "./public-snapshot-readiness.js";

function fixture(t: TestContext) {
  const previous = { ...process.env };
  process.env.NODE_ENV = "production";
  process.env.PUBLIC_RESPONSE_CACHE_BACKEND = "object-storage";
  process.env.PUBLIC_RESPONSE_CACHE_MODE = "publication";
  t.after(() => {
    for (const key of ["NODE_ENV", "PUBLIC_RESPONSE_CACHE_BACKEND", "PUBLIC_RESPONSE_CACHE_MODE"]) {
      if (previous[key] === undefined) delete process.env[key]; else process.env[key] = previous[key];
    }
  });
  t.mock.method(logger, "warn", (() => undefined) as never);
  t.mock.method(logger, "error", (() => undefined) as never);
  let time = 1_800_000_000_000;
  t.mock.method(Date, "now", () => time);
  const objects = new Map<string, string>();
  let generation = 0;
  const faults = { list: false, epochRead: false, fenceWrite: false, epochWrite: false, remove: false };
  const stats = { lists: 0, epochs: 0 };
  const store: PublicationStorage = {
    async uploadFromText(name, value) {
      if ((name.startsWith(PUBLICATION_PENDING_PREFIX) && faults.fenceWrite) || (name === PUBLICATION_EPOCH_OBJECT && faults.epochWrite)) {
        return { ok: false, error: { message: "simulated write failure", statusCode: 503 } };
      }
      objects.set(name, value);
      if (name === PUBLICATION_EPOCH_OBJECT) generation++;
      return { ok: true, value: null };
    },
    async list(options) {
      stats.lists++;
      if (faults.list) return { ok: false, error: { message: "simulated list failure", statusCode: 503 } };
      return { ok: true, value: [...objects.keys()].filter(name => name.startsWith(options?.prefix ?? "")).slice(0, options?.maxResults).map(name => ({ name })) };
    },
    async delete(name) {
      if (faults.remove) return { ok: false, error: { message: "simulated delete failure", statusCode: 503 } };
      objects.delete(name);
      return { ok: true, value: null };
    },
    async epochGeneration() {
      stats.epochs++;
      if (faults.epochRead) throw new Error("simulated metadata failure");
      return objects.has(PUBLICATION_EPOCH_OBJECT) ? String(generation) : "initial";
    },
  };
  t.mock.method(Client.prototype as unknown as { init: () => Promise<unknown> }, "init", async () => ({}));
  t.mock.method(Client.prototype, "downloadAsText", (async (name: string) => objects.has(name)
    ? { ok: true, value: objects.get(name) } : { ok: false, error: { statusCode: 404 } }) as never);
  t.mock.method(Client.prototype, "uploadFromText", store.uploadFromText);
  const coordinator = () => new PublicationCoordinator(() => store);
  return { objects, store, coordinator, stats, faults, advance: (ms: number) => { time += ms; } };
}

async function httpApp(t: TestContext, coordinator: PublicationCoordinator, handler: express.RequestHandler, version: string) {
  const app = express();
  app.use((_req, _res, next) => coordinator.forRequest(next));
  app.use(cachePublicResponses("page", path => path.startsWith("/public"), version, coordinator));
  app.all("/{*path}", handler);
  const server: Server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return (path = "/public", options?: RequestInit) => fetch(`http://127.0.0.1:${address.port}${path}`, options);
}

test("publication cache survives five-minute expiry and a process restart without database reads", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {}); // bootstrap generation
  let databaseReads = 0;
  const handler: express.RequestHandler = (_req, res) => { databaseReads++; res.send("published العربية"); };
  const first = await httpApp(t, f.coordinator(), handler, "long-lived");
  assert.equal(await (await first()).text(), "published العربية");
  f.advance(6 * 60_000);
  clearPublicResponseProcessCache(); // a restarted process has no local entries
  const restarted = await httpApp(t, f.coordinator(), handler, "long-lived");
  const hit = await restarted();
  assert.equal(hit.headers.get("x-counselo-response-cache"), "APP-STORAGE");
  assert.equal(await hit.text(), "published العربية");
  assert.equal(databaseReads, 1);
  f.advance(24 * 60 * 60_000);
  await restarted();
  assert.equal(databaseReads, 2, "a bounded daily repair read remains");
});

test("the next request on a warm peer sees an edit, withdrawal or republication", async t => {
  const f = fixture(t), writer = f.coordinator(), reader = f.coordinator();
  let body = "original", published = true, reads = 0;
  await writer.mutate(async () => {});
  const request = await httpApp(t, reader, (_req, res) => { reads++; res.status(published ? 200 : 404).send(published ? body : "Not found"); }, "withdrawal");
  const before = await request();
  const validator = before.headers.get("etag");
  assert.ok(validator);
  await writer.mutate(async () => { body = "edited"; });
  const after = await request("/public", { headers: { "If-None-Match": validator } });
  assert.equal(after.status, 200);
  assert.equal(await after.text(), "edited");
  assert.notEqual(after.headers.get("etag"), validator);
  await writer.mutate(async () => { published = false; });
  const withdrawn = await request();
  assert.equal(withdrawn.status, 404);
  assert.equal(await withdrawn.text(), "Not found");
  await writer.mutate(async () => { published = true; body = "republished"; });
  assert.equal(await (await request()).text(), "republished", "a cached 404 cannot hide new publication");
  assert.equal(reads, 4);
});

test("overlapping mutations and crashes cannot reopen the cache while a writer remains pending", async t => {
  const f = fixture(t), a = f.coordinator(), b = f.coordinator();
  const fenceA = await a.begin(), fenceB = await b.begin();
  await a.finish(fenceA);
  assert.equal((await f.coordinator().state()).cacheable, false);
  f.advance(7 * 24 * 60 * 60_000);
  assert.equal((await f.coordinator().state()).cacheable, false, "abandoned fences never expire into stale content");
  await b.finish(fenceB);
  assert.equal((await f.coordinator().state()).cacheable, true);
});

test("late responses finishing after an edit cannot repopulate the current revision", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let release!: () => void, started!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  const began = new Promise<void>(resolve => { started = resolve; });
  let count = 0;
  const request = await httpApp(t, f.coordinator(), async (_req, res) => {
    if (++count === 1) { started(); await waiting; res.send("old"); }
    else res.send("new");
  }, "late-writer");
  const oldRequest = request();
  await began;
  await writer.mutate(async () => {});
  release();
  assert.equal(await (await oldRequest).text(), "old");
  f.advance(15_001);
  assert.equal(await (await request()).text(), "new");
  assert.equal(await (await request()).text(), "new");
});

test("failed fences prevent writes; failed finalization retains a bypass and does not duplicate a committed save", async t => {
  const f = fixture(t), writer = f.coordinator();
  let writes = 0, warnings = 0;
  f.faults.fenceWrite = true;
  await assert.rejects(writer.mutate(async () => { writes++; }), /not saved/);
  assert.equal(writes, 0);
  f.faults.fenceWrite = false;
  f.faults.epochWrite = true;
  assert.equal(await writer.mutate(async () => { writes++; return 42; }, () => { warnings++; }), 42);
  assert.equal(writes, 1);
  assert.equal(warnings, 1);
  assert.ok([...f.objects.keys()].some(name => name.startsWith(PUBLICATION_PENDING_PREFIX)));
  assert.equal((await f.coordinator().state()).cacheable, false);
});

test("a failed database operation rotates the revision before releasing its fence", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const before = await f.store.epochGeneration();
  await assert.rejects(writer.mutate(async () => { throw new Error("database failed"); }), /database failed/);
  assert.notEqual(await f.store.epochGeneration(), before);
  assert.equal((await f.coordinator().state()).cacheable, true);
});

test("a no-op compare-and-swap removes its fence without rotating the published revision", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const before = await f.store.epochGeneration();

  const rows = await writer.mutate(async () => [], undefined, result => result.length > 0);

  assert.deepEqual(rows, []);
  assert.equal(await f.store.epochGeneration(), before);
  assert.equal((await writer.state()).cacheable, true);
  assert.equal(
    [...f.objects.keys()].filter(name => name.startsWith(PUBLICATION_PENDING_PREFIX)).length,
    0,
  );
});

test("storage errors and a missing control object bypass existing responses; late overwrites get new generations", async t => {
  const f = fixture(t), writer = f.coordinator();
  assert.equal((await writer.state()).cacheable, false, "missing state never restores an initial revision");
  await writer.mutate(async () => {});
  const reader = f.coordinator();
  const request = await httpApp(t, reader, (_req, res) => res.send("database"), "faults");
  await request();
  f.advance(15_001); f.faults.epochRead = true;
  assert.equal((await request()).headers.get("x-counselo-response-cache"), "BYPASS");
  f.faults.epochRead = false; f.faults.list = true; f.advance(15_001);
  assert.equal((await request()).headers.get("x-counselo-response-cache"), "BYPASS");
  f.faults.list = false;
  const oldPayload = f.objects.get(PUBLICATION_EPOCH_OBJECT)!;
  await writer.mutate(async () => {});
  const newer = await f.store.epochGeneration();
  await f.store.uploadFromText(PUBLICATION_EPOCH_OBJECT, oldPayload);
  assert.notEqual(await f.store.epochGeneration(), newer, "an old writer retry cannot resurrect the old cache key");
  f.objects.delete(PUBLICATION_EPOCH_OBJECT); f.advance(15_001);
  assert.equal((await request()).headers.get("x-counselo-response-cache"), "BYPASS");
});

test("cold bursts coalesce reads, preserve redirects and exclude authenticated, private and write traffic", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let reads = 0;
  const request = await httpApp(t, f.coordinator(), async (req, res) => {
    reads++;
    await new Promise(resolve => setTimeout(resolve, 10));
    if (req.path === "/public/redirect") { res.redirect(301, "/public/destination"); return; }
    if (req.path === "/public/cookie") res.setHeader("Set-Cookie", "private=test");
    res.send("body");
  }, "burst");
  await Promise.all(Array.from({ length: 12 }, () => request()));
  assert.equal(reads, 1);
  const lists = f.stats.lists;
  await request();
  assert.equal(f.stats.lists, lists + 1, "each new request verifies that its cached response is still current");
  for (const opts of [{ headers: { authorization: "Bearer test" } }, { method: "POST" }]) {
    const response = await request("/public", opts);
    assert.equal(response.headers.get("x-counselo-response-cache"), null);
  }
  await request("/admin"); await request("/admin");
  await request("/public/cookie");
  assert.equal((await request("/public/cookie")).headers.get("x-counselo-response-cache"), "MISS");
  await request("/public/redirect", { redirect: "manual" });
  const redirect = await request("/public/redirect", { redirect: "manual" });
  assert.equal(redirect.status, 301); assert.equal(redirect.headers.get("location"), "/public/destination");
  assert.equal(redirect.headers.get("x-counselo-response-cache"), "PROCESS");
});

test("all reads within one HTTP request share a fence check and the next request rechecks", async t => {
  const f = fixture(t), coordinator = f.coordinator();
  await coordinator.mutate(async () => {});
  await coordinator.forRequest(async () => {
    const [a, b] = await Promise.all([coordinator.state(), coordinator.state()]);
    assert.deepEqual(a, b);
    await coordinator.state();
    assert.equal(f.stats.lists, 1);
  });
  const writer = f.coordinator();
  await writer.begin();
  assert.equal((await coordinator.forRequest(() => coordinator.state())).cacheable, false);
  assert.equal(f.stats.lists, 2);
});

test("a transient publication inventory outage does not persist partial HTML", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let ready = false;
  const request = await httpApp(t, f.coordinator(), (_req, res) => {
    res.locals.skipPublicResponseCache = !ready;
    res.send(ready ? "current publication cards" : "core content");
  }, "partial-inventory");
  assert.equal(await (await request()).text(), "core content");
  ready = true;
  assert.equal(await (await request()).text(), "current publication cards");
  assert.equal((await request()).headers.get("x-counselo-response-cache"), "PROCESS");
});

test("tracking parameters share a cache entry while file disposition and unknown parameters remain distinct", () => {
  assert.equal(publicResponseCacheUrl("/api/work?utm_source=x&gclid=y"), "/api/work");
  assert.equal(publicResponseCacheUrl("/api/work/file?download=1&utm_medium=x"), "/api/work/file?download=1");
  assert.notEqual(publicResponseCacheUrl("/api/work?filter=x"), publicResponseCacheUrl("/api/work?filter=y"));
});


test("public collection snapshots coalesce distinct URLs and survive restart without sharing mutable objects", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let reads = 0;
  let records = [{ slug: "english", title: "Original" }, { slug: "arabic", title: "العربية" }];
  const load = async () => { reads++; return records; };
  const decode = (value: unknown) => value as typeof records;
  const cache = () => new PublicationDataCache(() => new Client(), f.coordinator(), true);
  const a = cache();
  const options = { allowDatabaseFallback: true };
  const results = await Promise.all(Array.from({ length: 12 }, () => a.read("blogs", load, decode, options)));
  assert.equal(reads, 1);
  results[0][0].title = "caller mutation";
  assert.equal((await a.read("blogs", load, decode, options))[0].title, "Original");
  f.advance(6 * 60_000);
  const b = cache();
  assert.equal((await b.read("blogs", load, decode, options)).find(row => row.slug === "missing"), undefined);
  assert.equal(reads, 1, "a different or invalid URL uses the same published snapshot");
  await writer.mutate(async () => { records = [records[1]]; });
  f.advance(15_001);
  assert.equal((await b.read("blogs", load, decode, options)).find(row => row.slug === "english"), undefined);
  assert.equal(reads, 2);
  f.advance(24 * 60 * 60_000);
  await b.read("blogs", load, decode, options);
  assert.equal(reads, 2, "an active publication snapshot remains valid across deployments and time");
});

test("prewarming replaces an existing snapshot with the current database records", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const cache = new PublicationDataCache(() => new Client(), f.coordinator(), true);
  let records = [{ slug: "old" }];
  const load = async () => records;
  const decode = (value: unknown) => {
    assert.ok(Array.isArray(value), "prewarm must validate the snapshot records, not the serialized envelope");
    return value as typeof records;
  };
  await cache.prime("blogs", load, decode);
  records = [{ slug: "current" }];
  await cache.prime("blogs", load, decode);
  const strict = new PublicationDataCache(() => new Client(), f.coordinator(), true);
  assert.deepEqual(await strict.read("blogs", async () => [{ slug: "should-not-load" }], decode, {
    allowDatabaseFallback: false,
  }), [{ slug: "current" }]);
});

test("startup prewarming cannot serve an older snapshot before rebuilding it", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const cache = new PublicationDataCache(() => new Client(), f.coordinator(), true);
  const decode = (value: unknown) => value as Array<{ slug: string }>;
  let records = [{ slug: "stale" }];
  await cache.prime("blogs", async () => records, decode);

  beginPublicSnapshotStartupPrewarm();
  t.after(() => {
    completePublicDataSnapshotStartupPrewarm();
    completePublicWorkFileSnapshotStartupPrewarm();
  });
  const strict = new PublicationDataCache(() => new Client(), f.coordinator(), true);
  await assert.rejects(
    strict.read("blogs", async () => [{ slug: "database-fallback" }], decode, {
      allowDatabaseFallback: false,
    }),
    { name: "PublicSnapshotUnavailableError" },
  );

  records = [{ slug: "rebuilt" }];
  await cache.prime("blogs", async () => records, decode);
  completePublicDataSnapshotStartupPrewarm();
  assert.deepEqual(
    await strict.read("blogs", async () => [{ slug: "database-fallback" }], decode, {
      allowDatabaseFallback: false,
    }),
    records,
  );
});

test("corrupt snapshots, pending writes and fenced rollback retain database reads", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const epoch = await f.store.epochGeneration();
  f.objects.set(`counselo/public-data-cache/v3/${epoch}/work.json`, "malformed");
  let reads = 0;
  const load = async () => { reads++; return [{ published: true }]; };
  const decode = (value: unknown) => value as Awaited<ReturnType<typeof load>>;
  const cache = new PublicationDataCache(() => new Client(), f.coordinator(), true);
  const options = { allowDatabaseFallback: true };
  await cache.read("work", load, decode, options);
  assert.equal(reads, 1);
  const fence = await writer.begin();
  f.advance(15_001);
  await cache.read("work", load, decode, options);
  await cache.read("work", load, decode, options);
  assert.equal(reads, 3);
  await writer.finish(fence);
  process.env.PUBLIC_RESPONSE_CACHE_MODE = "fenced";
  await cache.read("work", load, decode, options);
  assert.equal(reads, 4);
});

test("legal-update API and regional rendering reuse only the current published revision", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const version = "legal-updates";
  const servers: Server[] = [];
  const reads = { api: 0, page: 0, sitemap: 0 };
  const bodies = new Map([
    ["/sa/legal-updates", "Saudi English"],
    ["/syr/ar/legal-updates", "سوريا العربية"],
    ["/sa", "Saudi regional page"],
  ]);
  let failPages = false;

  const makeApp = async () => {
    const app = express();
    const coordinator = f.coordinator();
    app.use("/api", cachePublicResponses("api", isDatabaseBackedPublicApiPath, version, coordinator));
    app.get("/api/legal-updates", async (req, res) => {
      reads.api++;
      await new Promise(resolve => setTimeout(resolve, 10));
      if (failPages) {
        res.status(503).send("temporarily unavailable");
        return;
      }
      const path = String(req.query.path || "/legal-updates");
      const body = bodies.get(path);
      if (!body) {
        res.status(404).send("not found");
        return;
      }
      res.json({ path, body });
    });
    app.get("/api/legal-updates-sitemap", (_req, res) => {
      reads.sitemap++;
      res.type("application/xml").send("<urlset />");
    });
    app.use(cachePublicResponses("page", isCacheablePublicPagePath, version, coordinator));
    app.get(/^\/(?:sa|syr|uae)(?:\/.*)?$/, async (req, res) => {
      reads.page++;
      await new Promise(resolve => setTimeout(resolve, 10));
      if (failPages) {
        res.status(503).send("temporarily unavailable");
        return;
      }
      const body = bodies.get(req.path);
      if (!body) {
        res.status(404).send("not found");
        return;
      }
      res.type("html").send(body);
    });
    const server: Server = app.listen(0, "127.0.0.1");
    servers.push(server);
    await new Promise<void>(resolve => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    return `http://127.0.0.1:${address.port}`;
  };

  t.after(() => Promise.all(servers.map(server => new Promise<void>((resolve, reject) =>
    server.close(error => error ? reject(error) : resolve()),
  ))).then(() => undefined));

  const first = await makeApp();
  const saApi = "/api/legal-updates?path=%2Fsa%2Flegal-updates";
  const syrApi = "/api/legal-updates?path=%2Fsyr%2Far%2Flegal-updates";
  const burst = await Promise.all(Array.from({ length: 12 }, () => fetch(first + saApi)));
  assert.equal(reads.api, 1, "simultaneous anonymous readers share one database-backed render");
  assert.ok(burst.every(response => response.status === 200));
  assert.match(await (await fetch(first + syrApi)).text(), /سوريا العربية/);
  assert.equal(reads.api, 2, "language and jurisdiction filters remain distinct");
  assert.equal(isDatabaseBackedPublicApiPath("/work/public-sample/file"), false, "attachments use validated file snapshots and canonical document responses");
  assert.equal(isDatabaseBackedPublicApiPath("/work/public-sample"), true);
  assert.equal((await fetch(first + "/api/legal-updates-sitemap")).status, 200);
  assert.equal((await fetch(first + "/api/legal-updates-sitemap")).headers.get("x-counselo-response-cache"), "PROCESS");
  assert.equal(reads.sitemap, 1);
  assert.equal(await (await fetch(first + "/sa")).text(), "Saudi regional page");
  assert.equal(reads.page, 1);

  clearPublicResponseProcessCache();
  const restarted = await makeApp();
  assert.equal((await fetch(restarted + saApi)).headers.get("x-counselo-response-cache"), "APP-STORAGE");
  assert.equal((await fetch(restarted + "/sa")).headers.get("x-counselo-response-cache"), "APP-STORAGE");
  assert.deepEqual(reads, { api: 2, page: 1, sitemap: 1 }, "valid restart hits perform no database-backed work");

  await writer.mutate(async () => bodies.set("/sa", "Updated Saudi regional page"));
  f.advance(15_001);
  assert.equal(await (await fetch(restarted + "/sa")).text(), "Updated Saudi regional page");
  assert.equal(reads.page, 2, "publication rotates the shared revision");

  await writer.mutate(async () => bodies.delete("/sa"));
  f.advance(15_001);
  assert.equal((await fetch(restarted + "/sa")).status, 404);
  assert.equal(reads.page, 3, "withdrawal cannot reuse the published page");

  f.faults.epochRead = true;
  f.advance(15_001);
  await fetch(restarted + syrApi);
  await fetch(restarted + syrApi);
  assert.equal(reads.api, 4, "unavailable publication controls bypass cached responses");
  f.faults.epochRead = false;

  failPages = true;
  f.advance(15_001);
  const failingPath = "/api/legal-updates?path=%2Fuae%2Flegal-updates";
  assert.equal((await fetch(restarted + failingPath)).status, 503);
  assert.equal((await fetch(restarted + failingPath)).status, 503);
  assert.equal(reads.api, 6, "server errors are never cached");
});


test("private responses and unbounded URL variants never become shared cached content", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let reads = 0;
  const request = await httpApp(t, f.coordinator(), (req, res) => {
    reads++;
    if (req.path.endsWith("private")) res.setHeader("Cache-Control", "private, no-store");
    if (req.path.endsWith("vary")) res.setHeader("Vary", "Accept-Encoding, Cookie");
    res.send(`origin-${reads}`);
  }, "privacy-boundaries");
  for (const path of ["/public/private", "/public/vary", "/public?filter=a", "/public/%61lias"]) {
    const first = await (await request(path)).text();
    const second = await (await request(path)).text();
    assert.notEqual(first, second, path);
  }
  assert.equal([...f.objects.keys()].filter(key => key.includes("public-response-cache")).length, 0);
  const tracked = await (await request("/public?utm_source=fixture")).text();
  assert.equal(await (await request("/public?utm_source=another")).text(), tracked);
});

test("many missing routes use only short bounded process caching and preserve noindex", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let reads = 0;
  const request = await httpApp(t, f.coordinator(), (_req, res) => {
    reads++;
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.status(404).send("Not found");
  }, "negative-cache");
  for (let index = 0; index < 24; index++) await request(`/public/missing-${index}`);
  assert.equal([...f.objects.keys()].filter(key => key.includes("public-response-cache")).length, 0);
  const cached = await request("/public/missing-23");
  assert.equal(cached.status, 404);
  assert.equal(cached.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(cached.headers.get("x-counselo-response-cache"), "PROCESS");
  assert.equal(reads, 24);
  f.advance(15_001);
  await request("/public/missing-23");
  assert.equal(reads, 25, "a nonexistent URL is never held for the day-long positive TTL");
});

test("a delayed persistent read cannot repopulate the process cache after local invalidation", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  let body = "before edit";
  const request = await httpApp(t, f.coordinator(), (_req, res) => res.send(body), "delayed-read");
  await request();
  clearPublicResponseProcessCache();
  let release!: () => void, started!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const began = new Promise<void>(resolve => { started = resolve; });
  t.mock.method(Client.prototype, "downloadAsText", (async (name: string) => {
    const value = f.objects.get(name);
    started(); await gate;
    return value === undefined ? { ok: false, error: { statusCode: 404 } } : { ok: true, value };
  }) as never);
  const delayed = request();
  await began;
  body = "after edit";
  clearPublicResponseProcessCache();
  release();
  assert.equal(await (await delayed).text(), "after edit");
});


test("an older in-flight document publication cannot overwrite newer file bytes", async t => {
  const f = fixture(t), writer = f.coordinator();
  await writer.mutate(async () => {});
  const files = new PublicWorkFileCache(() => new Client(), f.coordinator(), true);
  const oldFile: PublicWorkFile = {
    slug: "concurrent-editions", published: true, confidentialityConfirmed: true,
    updatedAt: null, fileName: "edition.pdf", fileMimeType: "application/pdf",
    fileSize: 3, fileData: Buffer.from("old").toString("base64"), documentLanguage: "en",
  };
  let started!: () => void, release!: () => void;
  const began = new Promise<void>(resolve => { started = resolve; });
  const waiting = new Promise<void>(resolve => { release = resolve; });
  const first = files.prime(async () => { started(); await waiting; return [oldFile]; });
  await began;
  await writer.mutate(async () => {});
  const newFile = { ...oldFile, fileData: Buffer.from("new").toString("base64") };
  await files.prime(async () => [newFile]);
  release();
  await first;
  const restarted = new PublicWorkFileCache(() => new Client(), f.coordinator(), true);
  const current = await restarted.read(oldFile.slug, async () => { throw new Error("Unexpected database read"); });
  assert.equal(current?.fileData, newFile.fileData);
});

test("publication-backed canonical PDFs retain headers, avoid database reads and withdraw old bytes", async t => {
  const f = fixture(t), writer = f.coordinator(), reader = f.coordinator();
  await writer.mutate(async () => {});
  let visible = true;
  let bytes = Buffer.from("%PDF-1.7\nSynthetic publication integration fixture\n%%EOF");
  let file: PublicWorkFile = {
    slug: "published-pdf", published: true, confidentialityConfirmed: false,
    updatedAt: "2026-11-13T00:00:00.000Z", fileName: "Published.pdf",
    fileMimeType: "application/pdf", fileSize: bytes.length, fileData: bytes.toString("base64"),
    documentLanguage: "ar",
  };
  const files = new PublicWorkFileCache(() => new Client(), reader, true);
  await files.prime(async () => [file]);
  let databaseReads = 0;
  const load = async (slug: string) => {
    if (!visible || slug !== file.slug) return undefined;
    return files.read(slug, async () => { databaseReads++; throw new Error("Must use published snapshot"); });
  };
  const text = {
    slug: file.slug, sourceSHA256: createHash("sha256").update(bytes).digest("hex"),
    sourceUpdatedAt: String(file.updatedAt), fileSize: bytes.length, language: "ar" as const,
    checkedPageCount: 1, text: "نص اختباري من المستند المنشور\n",
  };
  const app = express();
  app.use((_req, res, next) => { res.setHeader("X-Frame-Options", "DENY"); next(); });
  app.use(cachePublicResponses("document", path => /^\/documents\/[^/]+\.pdf$/.test(path), "canonical-documents", reader));
  app.use("/documents", createPublicDocumentsRouter(load, [text]));
  app.use("/api", (_req, res, next) => { res.setHeader("X-Robots-Tag", "noindex, nofollow"); next(); });
  app.use("/api", cachePublicResponses("api", isDatabaseBackedPublicApiPath, "canonical-documents", reader));
  app.get("/api/work/:slug/file", createWorkAttachmentHandler(load));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.once("listening", resolve));
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  const request = (path: string, options?: RequestInit) => fetch(`http://127.0.0.1:${address.port}${path}`, options);
  for (const method of ["GET", "HEAD"]) {
    const response = await request("/documents/published-pdf.pdf", { method });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-type"), "application/pdf");
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-robots-tag"), null);
    assert.equal(response.headers.get("x-frame-options"), null);
    assert.equal(response.headers.get("link"), '<https://counselo-legal.com/documents/published-pdf.pdf>; rel="canonical"');
    assert.equal((await response.arrayBuffer()).byteLength, method === "HEAD" ? 0 : bytes.length);
  }
  const download = await request("/documents/published-pdf.pdf?download=1");
  assert.match(download.headers.get("content-disposition")!, /^attachment;/);
  await download.arrayBuffer();
  const legacy = await request("/api/work/published-pdf/file?download=1", { redirect: "manual" });
  assert.equal(legacy.status, 301);
  assert.equal(legacy.headers.get("location"), "/documents/published-pdf.pdf?download=1");
  await legacy.arrayBuffer();
  for (let repeat = 0; repeat < 2; repeat++) {
    const response = await request("/api/work/published-pdf/file", { redirect: "manual" });
    assert.equal(response.status, 301);
    assert.equal(response.headers.get("location"), "/documents/published-pdf.pdf");
    assert.equal(response.headers.get("x-robots-tag"), null);
    assert.equal(response.headers.get("x-counselo-response-cache"), null);
    await response.arrayBuffer();
  }
  assert.equal(await (await request("/documents/published-pdf.txt")).text(), text.text);
  await writer.mutate(async () => { visible = false; });
  f.advance(15_001);
  for (const path of ["/documents/published-pdf.pdf", "/documents/published-pdf.txt", "/documents/unknown.pdf"]) {
    const response = await request(path);
    assert.equal(response.status, 404);
    assert.match(response.headers.get("x-robots-tag")!, /noindex/);
    await response.arrayBuffer();
  }
  await writer.mutate(async () => { visible = true; });
  f.advance(15_001);
  bytes = Buffer.from("%PDF-1.7\nReplacement public PDF fixture\n%%EOF");
  file = { ...file, fileData: bytes.toString("base64"), fileSize: bytes.length, updatedAt: "2026-11-14T00:00:00.000Z" };
  await files.prime(async () => [file]);
  assert.deepEqual(Buffer.from(await (await request("/documents/published-pdf.pdf")).arrayBuffer()), bytes);
  const staleText = await request("/documents/published-pdf.txt");
  assert.equal(staleText.status, 404);
  await staleText.arrayBuffer();
  assert.equal(databaseReads, 0, "publication controls and object storage serve documents without PostgreSQL reads");
});
