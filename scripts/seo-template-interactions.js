async(page)=>{
 const cdp=await page.context().newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await page.setViewportSize({width:390,height:844});
 const attemptedWrites=[];await page.route('**/api/**',async r=>{if(!['GET','HEAD'].includes(r.request().method())){attemptedWrites.push(r.request().url());await r.abort();}else await r.continue();});
 const rows=[];
 try {
 for (const route of ["/contact", "/ar/contact"]) {
  const response = await page.goto("http://127.0.0.1:24441" + route, { waitUntil: "load" });
  const main = page.locator("main");
  await main.locator('a[href^="https://wa.me/"]').first().waitFor();
  const channels = await Promise.all(["https://wa.me/", "tel:", "mailto:"].map(prefix => main.locator(`a[href^="${prefix}"]`).count()));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  rows.push({ route, channels, pass: response.status() === 200 && channels.every(count => count > 0) && !overflow });
 }
 await page.goto("http://127.0.0.1:24441/contact?region=syr");
 await page.locator("header a.counselo-language").click();
 await page.waitForURL("**/ar/contact?region=syr");
 rows.push({ flow: "Arabic locale switch", pass: page.url().endsWith("/ar/contact?region=syr") });
 await page.locator('footer a[href="/uae/ar/services"]').first().click();
 await page.waitForURL("**/uae/ar/services");
 rows.push({ flow: "mobile jurisdiction directory", pass: page.url().endsWith("/uae/ar/services") });
 for(const route of ['/blog','/blog/ar','/our-work','/ar/our-work']){
  await page.goto('http://127.0.0.1:24441'+route,{waitUntil:'load'});await page.waitForTimeout(700);
  const prefix=route.includes('blog')?(route.endsWith('/ar')?'/blog/ar/':'/blog/en/'):(route.startsWith('/ar')?'/ar/our-work/':'/our-work/');
  const link=page.locator(`main a[href^="${prefix}"], #main-content a[href^="${prefix}"]`).first();const target=await link.getAttribute('href');await link.click();await page.waitForURL('**'+target);await page.locator('h1').waitFor();rows.push({flow:'collection-to-detail',route,target,pass:page.url().endsWith(target)&&!!await page.locator('h1').innerText()});
 }
 } catch(error) { await cdp.detach(); return {rows,attemptedWrites,error:String(error),pass:false}; }
 await cdp.detach();return {rows,attemptedWrites,pass:rows.every(r=>r.pass)&&attemptedWrites.length===0};
}
