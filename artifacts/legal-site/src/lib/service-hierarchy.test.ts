import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement, type ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HelmetProvider } from "react-helmet-async";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { COUNSELO_ENTITY_IDS, ENTITY_BASE_URL, getServicesForRegion, jurisdictionCrumb } from "@workspace/api-zod/browser";
import { LanguageProvider } from "../contexts/LanguageContext.ssr";
import { RegionProvider } from "../contexts/RegionContext";
import { getLegalProblemPages } from "./legal-problem-pages";
import { readJsonLd } from "./structured-data-audit";

function renderTrail(Component: ComponentType, pattern: string, paths: string[]) {
  const path = paths[paths.length - 1];
  const route = createElement(Route, { path: pattern, component: Component });
  const html = renderToStaticMarkup(createElement(Router, { ssrPath: path },
    createElement(RegionProvider, { children: createElement(LanguageProvider, { children:
      createElement(QueryClientProvider, { client: new QueryClient() }, createElement(HelmetProvider, {}, route)),
    }) })));
  const navLabel = path.split("/").includes("ar") ? "مسار التنقل" : "Breadcrumb";
  const navs = [...html.matchAll(new RegExp(`<nav aria-label="${navLabel}"[^>]*>([\\s\\S]*?)</nav>`, "g"))];
  assert.equal(navs.length, 1, path);
  const { documents } = readJsonLd(html);
  const lists = documents.filter(schema => schema["@type"] === "BreadcrumbList");
  const page = documents.find(schema => schema["@id"] === ENTITY_BASE_URL + path + "#webpage");
  assert.ok(page, path);
  const parentId = paths.length === 2 ? COUNSELO_ENTITY_IDS.website : ENTITY_BASE_URL + paths[paths.length - 2] + "#webpage";
  assert.deepEqual(page.isPartOf, { "@id": parentId }, path);
  assert.deepEqual(page.breadcrumb, { "@id": ENTITY_BASE_URL + path + "#breadcrumb" }, path);
  assert.equal(lists.length, 1, path);
  const items = lists[0].itemListElement as { position: number; name: string; item: string }[];
  assert.deepEqual(items.map(item => item.item), paths.map(url => ENTITY_BASE_URL + url), path);
  const visibleItems = [...navs[0][1].matchAll(/<li>(.*?)<\/li>/gs)];
  assert.equal(visibleItems.length, items.length, path);
  items.forEach(({ position, name }, index) => {
    assert.equal(position, index + 1, path);
    const expected = index === items.length - 1
      ? createElement("span", { "aria-current": "page" }, name)
      : createElement("a", { href: paths[index] }, name);
    assert.ok(visibleItems[index][1].includes(renderToStaticMarkup(expected)), path + " " + name);
  });
  return { html, names: items.map(item => item.name) };
}

test("regional service directories, practice areas and matters share their localized parent trails with JSON-LD", async () => {
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const [directory, practice, matter, urgent] = await Promise.all([
    import("../pages/services"), import("../pages/service-detail"), import("../pages/legal-problem-detail"), import("../pages/urgent-legal-assistance"),
  ]).finally(() => styles.deregister());
  for (const lang of ["en", "ar"] as const) {
    const home = lang === "ar" ? "/ar" : "/";
    const homeName = lang === "ar" ? "الرئيسية" : "Home";
    const globalUrgent = (lang === "ar" ? "/ar" : "") + "/urgent-legal-assistance";
    assert.equal(renderTrail(urgent.default, globalUrgent, [home, globalUrgent]).names[0], homeName);
    for (const region of ["sa", "syr", "uae"] as const) {
      const country = jurisdictionCrumb(region, lang);
      const directoryPaths = [home, country.path];
      const hub = renderTrail(directory.default, country.path, directoryPaths);
      assert.deepEqual(hub.names, [homeName, country.name], country.path);
      for (const service of getServicesForRegion(region)) {
        const path = country.path + "/" + service.slug;
        assert.ok(hub.html.includes(`href="${path}"`), country.path + " → " + path);
        if (service.kind === "priority-intake") {
          assert.deepEqual(renderTrail(urgent.default, path, [...directoryPaths, path]).names.slice(0, -1), hub.names, path);
          continue;
        }
        if (service.slug !== (region === "uae" ? "corporate-commercial" : "family-law")) continue;
        const practicePaths = [...directoryPaths, path];
        const parent = renderTrail(practice.default, country.path + "/:id", practicePaths);
        assert.deepEqual(parent.names.slice(0, -1), hub.names, path);
        const problems = getLegalProblemPages(region, service.slug);
        assert.ok(problems.length > 0, path);
        for (const problem of problems) {
          const child = path + "/" + problem.slug;
          assert.ok(parent.html.includes(`href="${child}"`), path + " → " + child);
        }
        const child = path + "/" + problems[0].slug;
        const detail = renderTrail(matter.default, country.path + "/:id/:problem", [...practicePaths, child]);
        assert.deepEqual(detail.names.slice(0, -1), parent.names, child);
      }
    }
  }
});
