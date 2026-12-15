import assert from "node:assert/strict";
import test from "node:test";
import express from "express";

test("the production handler redirects exact search aliases before database lookup and preserves genuine 404s", async () => {
  process.env.NODE_ENV = "production";
  process.env.DATABASE_URL = "postgresql://test:test@127.0.0.1:1/legacy_alias_fixture";
  const { registerOgPageRoutes } = await import("../og-pages.js");
  const { db, pool } = await import("@workspace/db");
  const select = test.mock.method(db, "select", (() => { throw new Error("A retained exact alias must not need a database lookup"); }) as never);
  const app = express();
  registerOgPageRoutes(app);
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    const aliases = [
      ["/sa/ar/services/criminal-procedure", "/sa/ar/services/criminal-law"],
      ["/sa/ar/ar/services/real-estate/property-encroachment-and-boundary-dispute", "/sa/ar/services/real-estate/property-encroachment-and-boundary-dispute"],
      ["/sa/services/civil-procedure", "/sa/services#civil-procedure"],
      ["/blog/anha-alaqd-bdwn-sbb-mshrwa", "/blog/ar/anha-aqd-alaml-bdwn-sbb-mshrwa"],
      ["/blog/Termination-of-Commercial-Contracts-under-Saudi-Law", "/blog/en/fskh-alaqd-altjary-fy-alnzam-alsawdy"],
      ["/blog/أنواع-العقود-في-القانون-السوري", "/blog/ar/consensual-formal-real-contracts-syrian-law"],
      ["/syr/ar/ar/services/arbitration/emergency-arbitration-and-interim-measures", "/syr/ar/services/arbitration/emergency-arbitration-and-interim-measures"],
      ["/sa/ar/services/criminal-procedure/investigation-rights", "/sa/ar/services/criminal-law/investigation-and-questioning"],
    ];
    for (const [from, to] of aliases) for (const method of ["GET", "HEAD"]) {
      const response = await fetch(origin + from, { method, redirect: "manual" });
      assert.equal(response.status, 301, from);
      assert.equal(response.headers.get("location"), to, from);
      await response.body?.cancel();
    }
    const absent = await fetch(`${origin}/sa/services/civil-procedure/evidence-and-procedural-objections`, { redirect: "manual" });
    assert.equal(absent.status, 404);
    assert.equal(absent.headers.get("location"), null);
    assert.match(await absent.text(), /noindex/i);
    assert.equal(select.mock.callCount(), 0);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    select.mock.restore();
    await pool.end();
  }
});
