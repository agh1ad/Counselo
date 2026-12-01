// Playwright CLI run-code callback. Open the production preview before running.
async (page) => {
  const origin = new URL(page.url()).origin;
  const suffix = "?service=enforcement#consultation-request";
  const checked = [];
  const errors = [];
  const captureError = error => errors.push(error.message);
  page.on("pageerror", captureError);
  try {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(origin + "/sa/contact" + suffix);
      for (const path of ["/sa/ar/contact", "/sa/contact"]) {
        await page.locator("header .counselo-language").click();
        await page.waitForURL(origin + path + suffix);
        const expected = "https://counselo-legal.com" + path;
        await page.waitForFunction(url => Array.from(document.head.querySelectorAll('link[rel="canonical"]')).some(link => link.href === url), expected);
        const fields = await page.evaluate(() => {
          const head = document.head;
          return {
            canonicals: Array.from(head.querySelectorAll('link[rel="canonical"]'), link => link.href),
            alternates: Array.from(head.querySelectorAll("link[hreflang]"), link => link.hreflang),
            counts: ['title', 'meta[name="description"]', 'meta[name="robots"]', 'meta[property="og:url"]', 'meta[property="og:locale"]']
              .map(selector => head.querySelectorAll(selector).length),
            direction: document.documentElement.dir,
          };
        });
        const uniqueAlternates = new Set(fields.alternates);
        if (fields.canonicals.length !== 1 || fields.canonicals[0] !== expected ||
            fields.counts.some(count => count !== 1) ||
            uniqueAlternates.size !== fields.alternates.length ||
            !uniqueAlternates.has("ar-SA") || !uniqueAlternates.has("en-SA") ||
            fields.direction !== (path.startsWith("/sa/ar/") ? "rtl" : "ltr")) {
          throw new Error(`Unexpected search metadata at ${path}, ${width}px: ${JSON.stringify(fields)}`);
        }
        checked.push({ width, path });
      }
    }
    if (errors.length) throw new Error(errors.join("\n"));
    return checked;
  } finally {
    page.off("pageerror", captureError);
  }
}
