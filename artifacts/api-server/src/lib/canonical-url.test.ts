import assert from "node:assert/strict";
import test from "node:test";
import { canonicalDestination } from "./canonical-url.js";

test("redirects www pages to the HTTPS apex hostname", () => {
  assert.equal(
    canonicalDestination({
      method: "GET",
      hostname: "www.counselo-legal.com",
      originalUrl: "/sa/about?source=test",
    }),
    "https://counselo-legal.com/about?source=test",
  );
});

test("removes trailing slashes from public pages and preserves query strings", () => {
  assert.equal(
    canonicalDestination({
      method: "HEAD",
      hostname: "counselo-legal.com",
      originalUrl: "/syr/ar/services///?topic=family",
    }),
    "/syr/ar/services?topic=family",
  );
});

test("leaves canonical pages, API routes, and non-idempotent requests alone", () => {
  assert.equal(
    canonicalDestination({
      method: "GET",
      hostname: "counselo-legal.com",
      originalUrl: "/about",
    }),
    null,
  );
  assert.equal(
    canonicalDestination({
      method: "GET",
      hostname: "counselo-legal.com",
      originalUrl: "/api/work/",
    }),
    null,
  );
  assert.equal(
    canonicalDestination({
      method: "POST",
      hostname: "www.counselo-legal.com",
      originalUrl: "/contact/",
    }),
    null,
  );
});

test("country URLs and legacy files redirect directly with their original language", () => {
  for (const region of ["sa", "syr", "uae"]) {
    for (const arabic of [false, true]) {
      const lang = arabic ? "/ar" : "";
      for (const page of ["", "/about", "/contact"]) {
        const source = `/${region}${lang}${page}`;
        const target = page ? lang + page : source + "/services";
        const flat = "/__pages/" + source.slice(1).replaceAll("/", "-") + ".html";
        for (const path of [source, flat, source + "///"]) {
          for (const method of ["GET", "HEAD"]) {
            assert.equal(canonicalDestination({ method, hostname: "counselo-legal.com", originalUrl: path }), target);
            assert.equal(canonicalDestination({ method, hostname: "www.counselo-legal.com", originalUrl: path + "?utm_medium=referral" }), "https://counselo-legal.com" + target + "?utm_medium=referral");
          }
        }
        assert.equal(canonicalDestination({ method: "GET", hostname: "counselo-legal.com", originalUrl: target }), null);
      }
      const request = { method: "GET", hostname: "counselo-legal.com", originalUrl: `/${region}${lang}/contact?service=family-law&problem=divorce` };
      assert.equal(canonicalDestination(request), `${lang}/contact?service=family-law&problem=divorce&region=${region}`);
      for (const query of ["work=representation", "consultation=family-law"]) {
        assert.equal(canonicalDestination({ ...request, originalUrl: `/${region}${lang}/contact?${query}` }), `${lang}/contact?${query}&region=${region}`);
      }
    }
  }
});

test("legacy privacy and terms URLs redirect to the matching document section in one HTTP hop", () => {
  for (const region of ["", "/sa", "/syr", "/uae"]) for (const lang of ["", "/ar"]) {
    for (const [page, section] of [["privacy-policy", "privacy"], ["terms-of-service", "terms"]]) {
      const source = `${region}${lang}/${page}`;
      const flat = "/__pages/" + source.slice(1).replaceAll("/", "-") + ".html";
      for (const request of [source, source + "/", flat, "/" + source.slice(1).replaceAll("/", "-")]) for (const method of ["GET", "HEAD"]) {
        const query = "?utm_source=old%20article&tag=one&tag=two";
        const target = `${lang}/privacy-and-terms${query}#${section}`;
        assert.equal(canonicalDestination({ method, originalUrl: request + query, hostname: "counselo-legal.com" }), target);
        assert.equal(canonicalDestination({ method, originalUrl: request + query, hostname: "www.counselo-legal.com" }), "https://counselo-legal.com" + target);
      }
    }
    assert.equal(canonicalDestination({ method: "GET", originalUrl: lang + "/privacy-and-terms", hostname: "counselo-legal.com" }), null);
  }
});
