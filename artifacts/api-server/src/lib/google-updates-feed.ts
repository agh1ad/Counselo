const SOURCE = "https://raw.githubusercontent.com/agh1ad/Counselo/search-freshness-state/google-updates.xml";
export const GOOGLE_UPDATES_URL = "https://counselo-legal.com/search-updates.xml";
export const GOOGLE_FEED_HUB = "https://pubsubhubbub.appspot.com/";

type PublishedFeed = { xml: string; updated?: number };
export function publishedGoogleFeed(request = fetch, clock = Date.now) {
  let cached: PublishedFeed | undefined;
  let expires = 0;
  let pending: Promise<PublishedFeed> | undefined;
  return async (): Promise<PublishedFeed> => {
    if (cached && expires > clock()) return cached;
    if (!pending) pending = (async () => {
      const result = await request(SOURCE, { redirect: "error", signal: AbortSignal.timeout(8_000) });
      if (!result.ok) throw new Error("Google change feed source returned HTTP " + result.status);
      const xml = await result.text();
      if (!xml.startsWith('<?xml version="1.0"') || !xml.includes('<rss version="2.0"') ||
          !xml.includes('rel="self" href="' + GOOGLE_UPDATES_URL + '"') ||
          !xml.includes('rel="hub" href="' + GOOGLE_FEED_HUB + '"') || !xml.trimEnd().endsWith("</rss>")) {
        throw new Error("Invalid verified Google change feed");
      }
      const date = xml.match(/<lastBuildDate>([^<]+)<\/lastBuildDate>/)?.[1];
      if (date && !Number.isFinite(Date.parse(date))) throw new Error("Invalid feed revision date");
      cached = { xml, updated: date ? Date.parse(date) : undefined };
      expires = clock() + 30_000;
      return cached;
    })().finally(() => { pending = undefined; });
    return pending;
  };
}
