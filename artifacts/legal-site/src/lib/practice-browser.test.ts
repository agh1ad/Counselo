import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { getConsultationPrice, getServicesForRegion } from "@workspace/api-zod/browser";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { LanguageContext } from "@/contexts/LanguageContextCore";
import { RegionProvider } from "@/contexts/RegionContext";
import { ar } from "@/translations/ar";
import { arSyr } from "@/translations/ar-syr";
import { arUae } from "@/translations/ar-uae";
import { en } from "@/translations/en";
import { enSyr } from "@/translations/en-syr";
import { enUae } from "@/translations/en-uae";
import { preparePublicTranslations } from "./public-translations";

test("regional directories render every local service and its written fee before filtering", async () => {
  const styles = registerHooks({
    load(url, context, next) {
      return url.endsWith(".css") ? { format: "module", source: "", shortCircuit: true } : next(url, context);
    },
  });
  const { PracticeBrowser } = await import("../pages/practice-browser").finally(() => styles.deregister());
  const translations = { sa: { ar, en }, syr: { ar: arSyr, en: enSyr }, uae: { ar: arUae, en: enUae } };
  for (const region of ["sa", "syr", "uae"] as const) {
    for (const lang of ["en", "ar"] as const) {
      const path = `/${region}${lang === "ar" ? "/ar" : ""}/services`;
      const t = preparePublicTranslations(translations[region][lang], region, lang);
      const value = { t, lang, isRTL: lang === "ar", toggleLang() {} };
      const children = createElement(LanguageContext.Provider, { value }, createElement(PracticeBrowser));
      const html = renderToStaticMarkup(createElement(Router, { ssrPath: path }, createElement(RegionProvider, { children })));
      assert.doesNotMatch(html, /type="search"|role="search"/);
      const links = Array.from(html.matchAll(/href="([^"]+)"[^>]*>(.*?)<\/a>/gs));
      const services = getServicesForRegion(region);
      assert.equal(links.length, services.length);
      for (const service of services) {
        const url = `${path}/${service.slug}`;
        const link = links.find(match => match[1] === url);
        assert.ok(link, url);
        const price = getConsultationPrice(region, service.slug);
        if (service.kind === "priority-intake") assert.doesNotMatch(link[2], /<bdi>/);
        else {
          assert.match(link[2], /<p>[^<]+<\/p>/, url);
          assert.ok(price, url);
          assert.ok(link[2].includes(lang === "ar" ? `<bdi>${price.amount} ` : `<bdi>${price.currency} ${price.amount}</bdi>`), url);
        }
      }
    }
  }
});
