# Saudi URL verification

The URL ledger joins the currently published HTML, the local production release and Google's URL Inspection result by full Saudi path. Google last-crawl timestamps are UTC. A blank Google canonical means the inspection response supplied no selected canonical.

## Coverage and language

The route denominator comes from the union of `getPublicRouteInventory()` and `getLegalProblemPaths()`, restricted to `/sa` and `/sa/`. It contains 243 English and 243 Arabic URLs. The sitemap index and all six child sitemaps were fetched and reconciled against that inventory.

For each Saudi URL, the HTTP check followed the response and verified 200 at the original path, one self-canonical, an indexable robots policy in the headers and raw HTML, Googlebot access through robots.txt, an H1, a title and description, server-rendered main text, language and direction, and structured data. It compared the HTML alternate set with the XML and checked the status, self-canonical and return annotation of each language target. It also checked the header's visible link to the opposite language and both Saudi Open Graph locales. The site already used `ar-SA` and `en-SA` hreflang. Social preview locale and crawlable navigation provide separate signals. [Google multilingual guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) · [Open Graph locale](https://ogp.me/#optional)

The final release also matched page titles and descriptions to their Open Graph fields on all 486 Saudi URLs. A scan of Saudi search snippets and Service descriptions found no promise of a free legal consultation, free legal advice or free representation. Both Saudi About pages state that the first discussion to identify the client’s questions is free and that CounselO agrees the consultation fee before giving legal advice. Both professional profiles describe court representation by CounselO’s Saudi-licensed lawyers.

The release contains 34 Saudi articles and 51 Saudi published-work records in each language. For all 170 editions, the published-content contact section describes the free first discussion, paid advice and representation by the same provider. The 68 article and work editions with a different or shared jurisdiction retained their existing enquiry copy. English and Arabic HTTP checks also covered one article and one work record to verify the dynamic delivery path.

## Link counts

Each source Saudi URL contributes at most one inbound link to a given target. The count excludes self-links, fragments as separate URLs, and duplicate anchors on the same page. It includes ordinary header, body and footer anchors in raw HTML. The same-language columns exclude cross-language links. The matter-source columns count links originating on nested Saudi matter guides. These figures describe the 486 regional pages as sources. Shared articles, published case URLs and other jurisdictions can contribute additional incoming links outside this denominator.

On the published baseline, each of the 218 matter guides per language had one same-language incoming page, its parent practice. In the local release all 218 guides in each language also receive a link from at least one other Saudi matter guide. The crawl found 469 distinct guide-to-guide links per language. Across all 243 Saudi pages in each language, median inbound links from distinct Saudi pages rose from one to four. Each Saudi law-office profile is two links from the regional homepage. Its same-language About page and its counterpart in the other language link to it.

Run the following from the repository root to repeat the per-URL graph on the published site and on a new production build.

```sh
python3 docs/saudi-seo-2026-12-01/measure_saudi_links.py --origin https://counselo-legal.com > live-links.csv
python3 docs/saudi-seo-2026-12-01/measure_saudi_links.py --dist artifacts/legal-site/dist > release-links.csv
pnpm --filter @workspace/legal-site run seo:validate
```

The native validator reads the complete prerendered release and checks canonical, hreflang, sitemap, internal links and page metadata. Saudi pages additionally require the exact translated header link and the regional social locales. The HTTP checks were run against the public site before deployment and against the local production server. An HTTP pass establishes that the content is available to crawl.

The [browser navigation regression](../../scripts/saudi-search-navigation-check.js) runs against an open production preview. It switches the contact page twice at mobile and desktop widths, retains the selected practice and fragment, and checks the canonical, hreflang, title, description, robots, Open Graph and text direction after the destination renders. This caught a second canonical left by the server-rendered page during some client navigations. The metadata component now retires the server copy after the browser commits the destination canonical.

## Google records

The URL Inspection API was queried for all 486 exact URLs on the verified URL-prefix property. Its verdict and selected canonical describe Google's stored index at inspection time. To reproduce, use `index.inspect` with the complete page URL and `siteUrl` set to `https://counselo-legal.com/`. The summary also records submitted sitemap download dates, errors and warnings from the Search Console Sitemaps API. The retired legal-updates sitemap still appears as an earlier separate submission. The currently published sitemap index omits it. [URL Inspection API](https://developers.google.com/webmaster-tools/v1/api_reference_index#url_inspection) · [Sitemaps API](https://developers.google.com/webmaster-tools/v1/sitemaps/list)

The exact-query CSV uses Search Analytics Web results for Saudi Arabia from November 2 through 29, 2026, inclusive. Each request filtered the country to `sau` and the query by exact equality, then grouped by query, page and device. A separate query-only request confirmed each reported total. [Search Analytics API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)
