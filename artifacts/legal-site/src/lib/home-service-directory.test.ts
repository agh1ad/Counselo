import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { getServicesForRegion } from "@workspace/api-zod/browser";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";

test("each homepage jurisdiction uses its own localized practice links and has no search field", async () => {
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const { HomeServiceDirectory } = await import("../components/home/home-service-directory")
    .finally(() => styles.deregister());
  for (const isArabic of [false, true]) {
    const root = isArabic ? "/ar" : "";
    const html = renderToStaticMarkup(createElement(Router, { ssrPath: root || "/" },
      createElement(HomeServiceDirectory, { isArabic })));
    assert.doesNotMatch(html, /type="search"|role="search"/);
    assert.equal(html.match(/type="radio"/g)?.length, 3);
    for (const region of ["sa", "syr", "uae"] as const) {
      const prefix = `/${region}${root}/services`;
      const panel = html.split(`id="services-${region}"`)[1].split("</div>")[0];
      const targets = Array.from(panel.matchAll(/href="([^"]+)"/g), match => match[1]);
      const practices = getServicesForRegion(region).filter(item => item.kind !== "priority-intake");
      assert.deepEqual(targets.sort(), [prefix, ...practices.map(item => `${prefix}/${item.slug}`)].sort());
    }
  }
});
