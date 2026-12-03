# Publishing and search freshness

Each site build writes a public `/search-freshness.json` manifest of rendered page fingerprints and redirect destinations. The IndexNow workflow reads this manifest and the six **production** child sitemaps after a push to main and on a five-minute GitHub Actions schedule. A Sunday reconciliation checks all URLs even if their change signals stayed the same. The production HTML, PDF or redirect must pass verification before its URL can be sent. An accepted notification records HTTP 200 or 202 in the Actions log.

The workflow uses the site’s existing public IndexNow key. It compares both Arabic and English URLs with the last acknowledged observation, including URLs that leave the sitemap. A withdrawn URL must serve a permanent redirect, 404 or 410. Before the owner publishes the first release, an HTTP 404 on the new manifest records a waiting state. Once observed, the manifest is required on every run. An unexpected 200 on a withdrawn page, temporary outage, canonical mismatch or indexing restriction fails the check. The next run retries pending changes. The existing Google Search Console integration can submit the live sitemaps after CMS edits when the production service account is configured.

Each language URL has its own IndexNow fingerprint. It covers the rendered text, machine-readable dates, page and social metadata, canonical and language alternates, complete JSON-LD, and link destinations, labels and relationships. A change to an HTML page’s sitemap modification date also triggers a verified notification. CSS classes, preload assets, hydration scripts and JSON object key order can change without triggering a submission.

The workflow also checks the public article and work inventories. A revised record can change the links on a different article, collection or service page even when that page keeps its own timestamp. An inventory change or a new build prompts a comparison of those pages with their acknowledged HTML. Only affected URLs enter the submission batch.

When upgrading an existing checkpoint, the workflow first reads the currently published pages and records the richer fingerprints alongside the previous observations. If publication overtakes that pass, it submits each remaining unverified HTML URL after checking its live response. A rejected batch keeps its previous checkpoint for the next run. Static sitemap dates continue to use the existing editorial history.

## Google recrawl notifications

Publishing an article, work sample or translation schedules the existing Search Console sitemaps and the bilingual editorial RSS feed. Once the public RSS advertises its WebSub hub, the publication hook broadcasts the current feed to Google’s hub. Edits arriving during delivery get another pass. Failed deliveries retry with backoff.

The production server checks the canonical release manifest at startup and on public traffic, at most once every five minutes per instance after startup. It submits the primary sitemap when the rendered Arabic or English page fingerprints, document editions, redirects or authoritative sitemap dates change. It records Google’s acceptance in the existing Replit cache bucket. An identical rebuild keeps its receipt. A release that has not yet reached the public domain is retried. This check also opens the public changes feed to trigger its Search Console registration.

The production check also maintains `/search-updates.xml`, a second RSS sitemap for changes to any verified canonical HTML page or PDF. It includes title, metadata, structured data, dates and related-link edits even when an article’s visible text stays the same. Redirected and withdrawn URLs leave this feed. A page date appears only when its authoritative modification date advances or a new page supplies one. The feed’s build date records when its contents changed. It retains a rolling 90 days on updates and retains the last batch across quiet periods.

The `search-freshness-state` branch holds the verified feed and its independent Google WebSub receipt. The website serves the feed at the canonical domain and advertises it in `robots.txt`. Serving a new revision triggers a check against the Search Console sitemap receipt. The workflow compares the public RSS byte for byte before notifying Google’s hub. If Google’s hub or IndexNow is unavailable, the successful channel keeps its own progress. GitHub controls when scheduled workflows start.

For a few urgent pages, use **URL Inspection → Request indexing** in the verified Search Console property. For specific removed sensitive wording, **Removals → Clear snippet in search** can temporarily clear the description while leaving the URL listed. Google sets crawl timing and generates the description for each query. [Google recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl) · [Google RSS and WebSub guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Search Console removals](https://support.google.com/webmasters/answer/9689846?hl=en)

## Operations

- The **Published search freshness** workflow serializes runs. Its `search-freshness-state` branch contains the acknowledged public URL digests. The workflow establishes branch access before sending. If the checkpoint push fails after IndexNow accepts a batch, restore the run’s acknowledged checkpoint artifact to that branch before rerunning. The repository’s `scripts/indexnow-production-baseline.json` seeds the first run with observed production responses from December 3, 2026.
- Open the Actions run for the checked and submitted counts, HTTP receipt and failed URLs. To repeat the reconciliation after a deployment, run the workflow manually or use `pnpm --filter @workspace/scripts run indexnow` with an authenticated GitHub CLI. Running a local build generates files without submitting URLs.
- A changed static page retaining an older sitemap date is flagged after the notification is acknowledged. Review the affected URL’s editorial history before setting a replacement date. Google, Bing and AI search providers select their own crawl times and displayed excerpts.

The build compares each fully static page’s rendered content with the prior published release. An unchanged fingerprint retains its verified date. For a release with a known substantive edit, set `STATIC_CONTENT_REVISED_AT` to its actual ISO date or timestamp. Only changed or new fingerprints can take that value. Without dated evidence the build leaves the optional date out. The 20-route initial baseline records the December 3 breadcrumb and profile revisions. Pages with live publication cards also omit the optional date because a withdrawal can change those pages independently of a deployment.

## December 3 production audit

The pre-release crawl covered 1,514 HTML pages, 61 PDFs, 395 legacy URLs and seven sitemap files. All 240 Arabic and English article and work-sample pages had the current CMS heading, title and description. The crawl found 118 regional practice pages with a nonreciprocal language fallback and four collection pages whose structured modification dates disagreed with their sitemaps.

The public blog build file and a slash/hyphen variant of the Saudi family-law page also returned HTTP 200. The release directs those aliases to their established public URLs. The release checks exercise edits and withdrawals on the compiled server in both languages.

[URL-level production observations (compressed CSV)](search-freshness-audit/2026-12-03-urls.csv.gz) · [Audit totals and method](search-freshness-audit/2026-12-03-summary.json)
