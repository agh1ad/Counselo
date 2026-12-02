async (page) => {
  await page.route("**/assets/*.js", route => route.abort());
  const rows = [];
  try {
    for (const path of ["/contact", "/ar/contact"]) {
      const response = await page.goto("http://127.0.0.1:24441" + path, { waitUntil: "load" });
      const main = page.locator("main");
      const channels = await Promise.all(["https://wa.me/", "mailto:", "tel:"].map(prefix =>
        main.locator(`a[href^="${prefix}"]`).count()));
      const directories = await Promise.all(["sa", "syr", "uae"].map(region =>
        page.locator("footer").locator(`a[href="/${region}${path.startsWith("/ar/") ? "/ar" : ""}/services"]`).count()));
      rows.push({ path, status: response.status(), pass: response.status() === 200 && [...channels, ...directories].every(count => count > 0) });
    }
    return { rows, pass: rows.every(row => row.pass) };
  } finally {
    await page.unroute("**/assets/*.js");
  }
}
