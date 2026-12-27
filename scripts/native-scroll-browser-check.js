// Run against a preview page with Playwright. A short wheel gesture must stay
// between sections even after the browser fires scrollend and the page is idle.
async (page) => {
  const origin = new URL(page.url()).origin;
  for (const route of ["/", "/ar", "/about", "/ar/about"]) {
    await page.goto(origin + route);
    await page.locator(".chapter-index").waitFor();
    await page.evaluate(() => document.fonts.ready);
    const { width, height } = page.viewportSize();
    await page.mouse.move(width / 2, height / 2);
    for (const [delta, expected] of [[145, 145], [-55, 90]]) {
      await page.mouse.wheel(0, delta);
      await page.waitForTimeout(900);
      const actual = await page.evaluate(() => window.scrollY);
      if (Math.abs(actual - expected) > 1) {
        throw new Error(`${route} scrolled to ${actual}px instead of ${expected}px`);
      }
    }
    const link = page.locator(".chapter-index a").nth(1);
    await link.click();
    await page.waitForFunction(() => document.querySelectorAll(".chapter-index a")[1].ariaCurrent === "location");
  }
}
