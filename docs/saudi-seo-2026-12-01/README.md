# CounselO Legal · Saudi organic search remediation

## Search performance

Google Search Console Web search, country Saudi Arabia, for the URL-prefix property `https://counselo-legal.com/`. The December 1 workbook covers November 2–29, 2026. Read-only Search Analytics queries reproduced its totals and supplied the comparison period and query-to-page breakdowns.

| Segment | October 5–November 1 | November 2–29 |
| --- | ---: | ---: |
| Property clicks / impressions | 28 / 1,738 | 8 / 1,636 |
| Property CTR / average position | 1.61% / 14.69 | 0.49% / 26.91 |
| Saudi Arabic URLs · clicks / impressions | 0 / 27 | 0 / 51 |
| Saudi English URLs · clicks / impressions | 19 / 553 | 2 / 699 |
| Disclosed queries containing Arabic letters · clicks / impressions | 0 / 63 | 0 / 70 |
| Exact query `medical malpractice lawyer` · clicks / impressions | 19 / 318 | 1 / 96 |
| Same medical query · CTR / average position | 5.97% / 4.25 | 1.04% / 3.35 |

The exact medical query accounts for 18 of the 20 fewer clicks. It lost both impressions and click-through rate despite an improvement in average position. In the current period all 96 impressions led to the English medical service page on desktop. The page overall recorded 126 impressions at position 14.48 across queries. The old title described compensation claims and the description referred to a “published category fee” without giving the price. The revised title names the lawyer and jurisdiction. The description covers claims and representation, free initial discussion and the SAR 500 written consultation. Historical displayed snippets, competing ads and search-result features could not be reconstructed. Their contribution to the decline is unknown.

Desktop `real estate lawyer` returned 0/8 clicks at position 2.75. Mobile `كونسلو` returned 0/10 on the Saudi Arabic homepage at position 8. These small samples warrant continued tracking. Public pages and organization metadata use the Arabic name كاونسلو and the English name CounselO Legal. The observed spelling variant stays in Search Console measurement.

The workbook's disclosed queries total 725 impressions and its listed pages total 776. A country filter includes shared articles, PDFs and other jurisdictions shown to Saudi users. The Arabic and English landing-path segments measure Saudi regional URLs. Their totals and the disclosed query rows should not be used to allocate all 1,636 impressions. For overlapping queries, property and page impressions have different aggregation rules. [Performance data](performance-baseline.csv) · [Query and page breakdown](query-page-overlap.csv) · [Exact query, landing page and device](saudi-query-page-device.csv) · [Google’s aggregation guidance](https://support.google.com/webmasters/answer/7576553)

## Repository changes

- The Saudi homepage introduces CounselO’s legal services, including consultations, drafting, negotiation and representation through its licensed lawyers. The directory lets clients choose the relevant practice. Contact receives new legal matters, requests for representation and follow-up. In Search Console, “legal consultation in saudi arabia” appeared on both Home and Contact. Generic consultation queries also surfaced the directory. The home and directory now lead with different information and link to the individual practices. Commercial disputes, debt collection, employment and medical malpractice are visible in the first six homepage service cards in both languages.
- The Saudi search registry supplies individually edited Arabic and English search clusters to the research matrix and the rendering code. The service title, H1, introduction, directory and navigation labels now use the same practice owner. Matter pages address narrower document and procedure questions. For “debt collection in saudi arabia,” the hub received 15 page impressions, the trade-debt guide 19 and the payment-order guide 20. The two guides distinguish proving an unpaid commercial debt from applying for a payment order. Three overlapping tender guides cover the bidding conditions, responding to a request about a submitted bid, and challenging an exclusion or award. The two shareholder guides distinguish claims to contributions or profits from voting rights and company resolutions. [Practice-by-practice comparisons and sources](keyword-research.md)
- The reviewed competitors explain who undertakes the work, which documents to prepare and how fees apply. CounselO’s pages explain that the initial discussion to describe the matter and identify legal questions is free. Published consultation fees apply to substantive advice. Clients can also ask CounselO directly to draft, negotiate, file or represent them. Its own licensed lawyers handle representation under the agreed scope and fee. WhatsApp and email preserve the selected matter and work requested. These comparisons reflect the pages reviewed on the research date. [Al Othman consultation](https://alothmanlaw.sa/legal-consultation-in-saudi-arabia/) · [Kawkaba consultation](https://kawkaba.sa/ar/legal-consultation) · [Usus consultation](https://ususlawfirm.com/en/service/legal-consultations/)
- The debt-enforcement FAQ and published promissory-note article now explain the October 29 commencement of the Saudi Execution Law and the one-year transitional rule for earlier qualifying bills and notes. Both raw and previously corrected article versions receive the update. The change records an editorial revision without attributing a new professional review. [Commencement announcement](https://spa.gov.sa/N2708525) · [Transitional provisions](https://www.uqn.gov.sa/decisions-and-regulations/council-of-ministers-decisions/4000867)
- A Saudi matter can now lead directly to related issues in the same jurisdiction. Service and matter pages link to official legal references. The Saudi About pages link to the Saudi law-office profile in each language. Topic-specific links connect case studies to services and articles, including Saudi custody and medical malpractice. Four published Saudi articles and ten work samples had service tags belonging to another jurisdiction. The publishing classifier, public projection, prerender and navigation now resolve them to supported Saudi services.
- The Abdullah Al-Anzi office profile links directly to its Saudi Bar Association firm record, with a separate lawyer licence lookup. The registry confirms the named proprietor and Dammam main office. CounselO, Baghdadi Law and Omar Al-Baghdadi retain distinct identities and links describing their actual professional relationships. A link to an associated organization is first-party corroboration. [Saudi Bar Association firm record](https://eservice.sba.gov.sa/directory/855) · [Omar’s organizations](https://omarbaghdadi.com/companies-and-organizations) · [Baghdadi Law’s profile](https://www.baghdadilaw.co/who-we-are)

## Arabic indexing and discovery

Google URL Inspection covered all 486 Saudi sitemap URLs. Google indexed 198 of 243 Arabic pages (81.5%) and 202 of 243 English pages (83.1%), including every practice and urgent landing in both languages. Google selected the exact declared canonical for all 400 indexed URLs. Every selected canonical reported in the inspections matched the declared URL. Among Arabic URLs, 32 were unknown and 13 discovered but unindexed. This group included 44 matter guides and the privacy page. Among English URLs, 11 were unknown, 10 discovered but unindexed and 20 crawled but unindexed.

Google’s last reported crawl of every Arabic service landing, and 11 of 18 English service landings, preceded its previous November 18 sitemap revision. The 1.6-point difference in index coverage alone cannot explain the 51 versus 699 regional landing-page impressions. The evidence points to discovery limits deeper in the site alongside weak visibility for already-indexed commercial pages. The data does not establish the precise weight of content, competition, authority or demand in Google’s rankings.

The public Saudi HTML, regional page pairs and sitemap were already crawlable. Before remediation all 436 matter pages had only one incoming link from another Saudi regional page. Global articles and work samples are outside that particular link count. The revised guides link to a related legal question where a client may need to take another step. For example, an eviction notice can lead to the unpaid-rent claim and a tax-invoice correction can lead to electronic invoicing compliance. The final graph has 469 same-language guide-to-guide connections in each edition. All 218 Saudi matter guides in each language now receive a link from another matter guide. The update also adds a crawlable language-switch anchor; the same regional URLs, HTML alternate tags and sitemap architecture remain in use. The Saudi Open Graph locale now uses `en_SA` and `ar_SA` for social sharing. [Google’s multilingual site guidance](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)

## Release files and verification evidence

| Area | Main implementation files |
| --- | --- |
| Search terms and on-page copy | `saudi-service-search.ts`, `regional-seo-matrix.ts`, `saudi-service-briefs.ts`, `saudi-service-briefs-expanded.ts`, `search-intent-copy.ts`, `legal-problem-pages.ts`, `saudi-matter-search.ts`, `saudi-matter-connections.ts`, `service-detail.tsx`, `legal-problem-detail.tsx`, `urgent-legal-assistance.tsx` |
| Client journey | `home.tsx`, `services.tsx`, `saudi-home-introduction.tsx`, `practice-directory.tsx`, `consultation-price.tsx`, `contact.tsx`, `contact-direct-links.ts`, `whatsapp-float.tsx` |
| Metadata, entities and discovery | `SEOHead.tsx`, `navbar.tsx`, `site-content-dates.ts`, `firm-profile.tsx`, `about-content.ts`, `entity-architecture.ts`, `site-section-meta.ts`, the Saudi sitemap and the regional keyword matrix |
| Articles and case studies | `article-context.ts`, `work-context.ts`, `saudi-service-assignment.ts`, `public-blog-repairs.ts`, `public-work-repairs.ts`, `article-body-corrections.ts`, `blog-post.tsx`, `work-sample.tsx`, and their publishing routes |

The [practice comparison](practice-rendering.csv) pairs each previous title and H1 with the new rendered title, H1 and snippet. The [URL ledger](saudi-url-verification.csv) records public HTML, local release checks and Google’s index status by path. The [publication audit](publication-http.csv) covers all 58 published articles and 51 Saudi case studies in both languages. The [method](technical-method.md) and [verification summary](technical-verification.json) document the checks and exclusions.

## External authority opportunities

| Destination | Appropriate next action | Who controls it |
| --- | --- | --- |
| [Saudi Bar Association firm directory](https://eservice.sba.gov.sa/directory/855) and [Najiz practising-lawyer directory](https://www.moj.gov.sa/English/eServices/pages/10abd1a2-a4c2-4951-a464-ac926eb24417.aspx) | The registered office can keep its own firm particulars current. Use Najiz to check the individual practitioner. | The office and registries control their records. |
| [King Saud University Journal of Law and Political Science](https://lawposj.ksu.edu.sa/en/node/1045) and [Ministry of Justice Al Adl journal](https://adlm.moj.gov.sa/publish.aspx) | An appropriately qualified author can submit original scholarship, such as an analysis of how enforcement courts handle older promissory notes, under the journal’s authorship and originality rules. | The editors decide acceptance, attribution and references. |
| [Legal 500 Saudi dispute resolution](https://www.legal500.com/c/saudi-arabia/dispute-resolution/firms) | The eligible Saudi office can submit matters it handled, with accurate role attribution and referees who have agreed to be contacted. | Independent researchers determine inclusion. [Research process](https://www.legal500.com/faqs/) |

No external submission, profile edit or outreach was made. Any resulting mention or link depends on the publisher or directory.

## Release verification

The production web build, API bundle and workspace type checks passed. The full regression suites passed all 312 frontend tests and 236 API tests. The Saudi sitemap records the December 2 editorial revision for 482 URLs and preserves the previous revision dates for the four policy URLs. The site-wide validator passed on all 1,538 pages with zero errors and zero warnings. The local HTTP crawl used a read-only snapshot of the public article and case inventory. Tests followed intake links and inspected the prepared WhatsApp and email messages without sending client enquiries.

The bilingual coverage check included 34 standard practice landings, 436 matter guides and both urgent-service landings. All 470 standard pages offered free initial contact, paid written advice and direct representation under the correct service and language. The two urgent pages displayed the free initial discussion and the terms for quoted work. The registry comparison preserved all 276 Syrian and 154 UAE keyword rows. All 218 publication URLs passed, including the Saudi service and representation links on 170 publication editions. All 944 contextual link instances resolved across 210 distinct destinations.

Chrome checks at 390 and 1,440 pixels covered Saudi homepage, service directory, medical malpractice, a debt matter and the Saudi law-office profile. They also exercised forward and back navigation, retained language-switch parameters and confirmed one current canonical in both languages. Syrian and UAE directory switches retained their own regional metadata.

## Post-deployment targets

Record the actual publication date as day 0. Use final Web data, country Saudi Arabia, on the same URL-prefix property. Review consecutive complete 28-day windows at days 28, 56 and 84. The targets apply to the final 28-day window. Actual rankings and demand can vary.

| Measure | Baseline | Day 57–84 target |
| --- | ---: | ---: |
| Country-filtered clicks / impressions / CTR | 8 / 1,636 / 0.49% | ≥16 / ≥1,800 / ≥0.8% |
| Saudi Arabic URLs · clicks / impressions | 0 / 51 | ≥2 / ≥100 |
| Submitted/indexed Saudi Arabic URLs | 198 of 243 | ≥210 of the same 243, with any removals explained |
| Exact medical query · Saudi desktop, English service | 1/96, 1.04% CTR | ≥2.0% CTR if at least 100 impressions accrue |

For Arabic page performance use the page regex `^https://counselo-legal[.]com/sa/ar(/|$)`. Track disclosed Arabic-script queries separately, with and without branded spellings. Reinspect the same 45 initially excluded Arabic URLs for index status and selected canonical. For the medical snippet compare desktop performance at a similar average position, and pool adjacent windows if impressions fall below 100. Track impressions, clicks and position for the five priority Arabic terms and their intended landing pages. A shift in the mix of new long-tail searches can move the property-wide average position even when individual pages improve.
