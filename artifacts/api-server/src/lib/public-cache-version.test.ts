import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { once } from "node:events";
import express from "express";
import { buildFileHeaders } from "@workspace/api-zod/build-file-cache";
import { readPublicCacheDeploymentVersion } from "./public-cache-version.js";

function fixture() {
  const cwd = mkdtempSync(path.join(tmpdir(), "counselo-cache-version-"));
  const dist = path.join(cwd, "artifacts/legal-site/dist");
  const api = path.join(cwd, "artifacts/api-server/dist/index.mjs");
  mkdirSync(path.join(dist, "public"), { recursive: true });
  mkdirSync(path.dirname(api), { recursive: true });
  writeFileSync(api, "// bundled renderer and public repair code version one");
  writeFileSync(path.join(dist, "public/search-freshness.json"), JSON.stringify({ digest: "first" }));
  writeFileSync(path.join(dist, "public/index.html"), '<script src="/assets/index-first.js"></script>');
  writeFileSync(path.join(dist, "ssr-template.html"), '<script src="/assets/index-first.js"></script><div id="root"></div>');
  return { cwd, dist, api, options: { cwd, moduleUrl: pathToFileURL(api).href } };
}

test("deployment identity is stable across restarts and installation paths but changes with API or frontend artifacts", () => {
  const first = fixture();
  const otherLocation = fixture();
  try {
    const identity = readPublicCacheDeploymentVersion(first.options);
    assert.match(identity!, /^[a-f0-9]{64}$/);
    assert.equal(readPublicCacheDeploymentVersion(first.options), identity);
    assert.equal(readPublicCacheDeploymentVersion(otherLocation.options), identity, "absolute paths must not split the same build");
    assert.equal(readPublicCacheDeploymentVersion({ ...first.options, cwd: path.join(first.cwd, "artifacts/api-server") }), identity, "pnpm package cwd uses the same frontend");
    writeFileSync(first.api, "// bundled renderer and public repair code version two");
    const changedApi = readPublicCacheDeploymentVersion(first.options);
    assert.notEqual(changedApi, identity, "API-only repairs must invalidate public API and HTML");
    writeFileSync(path.join(first.dist, "public/index.html"), '<script src="/assets/index-second.js"></script>');
    const changedFrontend = readPublicCacheDeploymentVersion(first.options);
    assert.notEqual(changedFrontend, changedApi, "frontend asset references must invalidate cached HTML");
    writeFileSync(path.join(first.dist, "ssr-template.html"), '<script src="/assets/index-second.js"></script><div id="root"></div>');
    assert.notEqual(readPublicCacheDeploymentVersion(first.options), changedFrontend, "the shell used by the renderer must participate");
    const beforeSearch = readPublicCacheDeploymentVersion(first.options);
    writeFileSync(path.join(first.dist, "public/search-freshness.json"), JSON.stringify({ digest: "changed-service" }));
    const beforeDocuments = readPublicCacheDeploymentVersion(first.options);
    assert.notEqual(beforeDocuments, beforeSearch, "a changed route invalidates shared bodies even if the homepage is unchanged");
    const documentAssets = path.join(path.dirname(first.api), "assets/work-document-revisions");
    mkdirSync(documentAssets, { recursive: true });
    writeFileSync(path.join(documentAssets, "manifest.json"), JSON.stringify({ version: 1, documents: [{ pdfSHA256: "first" }] }));
    const firstEdition = readPublicCacheDeploymentVersion(first.options);
    assert.notEqual(firstEdition, beforeDocuments, "adding a PDF edition must invalidate cached documents");
    writeFileSync(path.join(documentAssets, "manifest.json"), JSON.stringify({ version: 1, documents: [{ pdfSHA256: "second" }] }));
    assert.notEqual(readPublicCacheDeploymentVersion(first.options), firstEdition, "asset-only PDF revisions must invalidate old cached bodies");
  } finally {
    rmSync(first.cwd, { recursive: true, force: true });
    rmSync(otherLocation.cwd, { recursive: true, force: true });
  }
});

test("source mode and missing production artifacts disable persistence without an unstable fallback", () => {
  const item = fixture();
  try {
    assert.equal(readPublicCacheDeploymentVersion({ ...item.options, moduleUrl: pathToFileURL(path.join(item.cwd, "src/index.ts")).href }), null);
    rmSync(path.join(item.dist, "ssr-template.html"));
    assert.equal(readPublicCacheDeploymentVersion(item.options), null);
    rmSync(item.api);
    assert.equal(readPublicCacheDeploymentVersion(item.options), null);
  } finally {
    rmSync(item.cwd, { recursive: true, force: true });
  }
});

test("static revalidation compares bytes across releases with identical file sizes and timestamps", async t => {
  const filename = "sitemap-core.xml";
  const root = mkdtempSync(path.join(tmpdir(), "counselo-static-etag-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, filename);
  const publish = (body: string) => {
    writeFileSync(file, body);
    utimesSync(file, 1234567890, 1234567890);
    return buildFileHeaders(root);
  };
  let headers = publish("<old/>");
  const app = express();
  app.use(express.static(root, {
    lastModified: false,
    setHeaders: (res, name) => { for (const [key, value] of Object.entries(headers(name))) res.setHeader(key, value); },
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}/${filename}`;
  const original = await fetch(url);
  const previousTag = original.headers.get("etag");
  assert.ok(previousTag);
  assert.equal(original.headers.get("last-modified"), null);
  assert.equal(await original.text(), "<old/>");
  const conditional = { headers: { "if-none-match": previousTag, "cache-control": "max-age=0" } };
  assert.equal((await fetch(url, conditional)).status, 304);
  headers = publish("<new/>");
  const updated = await fetch(url, conditional);
  assert.equal(updated.status, 200);
  assert.equal(await updated.text(), "<new/>");
  assert.notEqual(updated.headers.get("etag"), previousTag);
  assert.equal(updated.headers.get("cache-control"), "public, no-cache, must-revalidate");
});
