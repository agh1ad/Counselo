# CounselO bilingual site migration

Verified on 3 December 2026 against local production builds based on `a1b55cd4f20d`. The English and Arabic editions now share one homepage, About page, Contact page and combined Privacy and Terms page per language. Country service directories own the geographic search intent. The six local office profile URLs still resolve directly.

## Permanent redirects

Each cell shows the former URL and its destination on `https://counselo-legal.com`. Each of the 18 former Home, About and Contact URLs returned a server-side 301 followed by a same-language 200. Incoming service-specific Contact links retain their case context and jurisdiction. Bare Contact URLs land on the global contact page.

| Jurisdiction and language | Home | About | Contact |
| --- | --- | --- | --- |
| Saudi Arabia, English | `/sa` → `/sa/services` | `/sa/about` → `/about` | `/sa/contact` → `/contact` |
| Saudi Arabia, Arabic | `/sa/ar` → `/sa/ar/services` | `/sa/ar/about` → `/ar/about` | `/sa/ar/contact` → `/ar/contact` |
| Syria, English | `/syr` → `/syr/services` | `/syr/about` → `/about` | `/syr/contact` → `/contact` |
| Syria, Arabic | `/syr/ar` → `/syr/ar/services` | `/syr/ar/about` → `/ar/about` | `/syr/ar/contact` → `/ar/contact` |
| UAE, English | `/uae` → `/uae/services` | `/uae/about` → `/about` | `/uae/contact` → `/contact` |
| UAE, Arabic | `/uae/ar` → `/uae/ar/services` | `/uae/ar/about` → `/ar/about` | `/uae/ar/contact` → `/ar/contact` |

### Privacy and Terms redirects

The former country policy pages and the four unprefixed policy aliases redirect to the corresponding section of one global document per language. The two canonical pages are `/privacy-and-terms` and `/ar/privacy-and-terms`.

| Country or alias | Former Privacy URLs | Former Terms URLs |
| --- | --- | --- |
| Saudi Arabia | `/sa/privacy-policy` → `/privacy-and-terms#privacy` · `/sa/ar/privacy-policy` → `/ar/privacy-and-terms#privacy` | `/sa/terms-of-service` → `/privacy-and-terms#terms` · `/sa/ar/terms-of-service` → `/ar/privacy-and-terms#terms` |
| Syria | `/syr/privacy-policy` → `/privacy-and-terms#privacy` · `/syr/ar/privacy-policy` → `/ar/privacy-and-terms#privacy` | `/syr/terms-of-service` → `/privacy-and-terms#terms` · `/syr/ar/terms-of-service` → `/ar/privacy-and-terms#terms` |
| UAE | `/uae/privacy-policy` → `/privacy-and-terms#privacy` · `/uae/ar/privacy-policy` → `/ar/privacy-and-terms#privacy` | `/uae/terms-of-service` → `/privacy-and-terms#terms` · `/uae/ar/terms-of-service` → `/ar/privacy-and-terms#terms` |
| Global aliases | `/privacy-policy` → `/privacy-and-terms#privacy` · `/ar/privacy-policy` → `/ar/privacy-and-terms#privacy` | `/terms-of-service` → `/privacy-and-terms#terms` · `/ar/terms-of-service` → `/ar/privacy-and-terms#terms` |

## Content and search coverage

- Global About brings together the Saudi, Syrian and UAE team information, office profiles, professional credentials and verification links. Global Contact supports the existing phone, WhatsApp and email journeys. Links from a particular service or legal matter carry its jurisdiction, topic and applicable published fee.
- The Syrian directory covers online consultations from abroad, commercial contract review and representation in Syria. It links directly to the contract-review matter and retains the earlier homepage's local coverage and document guidance. The repository's historical search observations include the old Syrian homepage for consultation and contract-review queries in both languages.
- The Saudi directory covers consultation, contract work, disputes and court representation. It distinguishes the free initial discussion from paid written advice and links to the existing Saudi practice and matter pages. The UAE directory covers consultation and representation in the relevant emirate and highlights mainland and free-zone distinctions.
- Each homepage features the three largest published matters by the documented amount at issue. Separate article and work carousels show the six latest publications in each category, with manual navigation, three-second rotation and reduced-motion support.
- The combined policy pages retain the privacy frameworks for each jurisdiction, data-handling terms, consultation fees, engagement and representation conditions.
- Existing case studies, legal articles, service URLs and their translations remain available. Stored article-body links and legacy editorial profile and correction URLs resolve to their localized successors. The database migration changes defaults for future records. Existing editorial credits and sources remain intact.

## Search hierarchy

The English and Arabic homepages identify the same CounselO organization and website. Each homepage links directly to the global About and Contact pages, the three country directories, the Legal Library and Our Work in its own language.

| Branch | Reader’s path |
| --- | --- |
| Jurisdiction-specific services | Home → legal services in the country → practice area → individual matter |
| Firm and lawyer profiles | Home → About CounselO → member firm |
| Articles | Home → Legal Library → Legal Articles → article |
| Portfolio | Home → Our Work → case study |

The visible links and the `BreadcrumbList` describe the same path. Individual articles retain their jurisdiction and their existing URLs within the Legal Library. The portfolio has a separate top-level collection. Google chooses sitelinks for each query and currently supports visible search-result breadcrumbs on desktop. [Google’s sitelink guidance](https://developers.google.com/search/docs/appearance/sitelinks) · [Breadcrumb documentation](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)

[Per-page hierarchy and click depth](hierarchy.csv) · [Hierarchy audit totals](hierarchy-summary.json) · [Reproduce the hierarchy audit](hierarchy.md)

## Verification

| Check | Result |
| --- | --- |
| Sitemap comparison against the Git base | 1,599 entries before and 1,573 after. Removed 30 regional pages. Added `/contact`, `/ar/contact`, `/privacy-and-terms` and `/ar/privacy-and-terms`. |
| Production build and typechecking | The workspace production build passed. Client assets, SSR, API and prerender completed. All 1,512 HTML routes rendered. |
| Regression suites | 318 legal-site tests and 243 API tests passed. |
| Search hierarchy | All 756 English and 756 Arabic pages are reachable within two same-language links of their homepage. All 1,510 parent–child links work in both directions. Visible breadcrumbs match their JSON-LD on every interior page. The audit found zero orphan pages and zero wrong-language links. |
| Crawlable HTML | All 1,512 canonical pages returned 200 in the local production HTTP crawl. The audit checked initial H1, title, canonical, language, direction, indexability, hreflang, links and JSON-LD. All internal page links and fragment targets resolved. All 3,208 localized hreflang links were reciprocal. |
| Sitewide SEO validation | 1,512 pages, zero errors and zero warnings. The SEO ledger also reconciled 61 document URLs with zero additional issues. |
| Redirect behavior | All 1,392 requests passed against the standalone SSR and Replit application entry points. The checks covered 624 corporate URL requests and 768 policy URL requests, including GET, HEAD, apex/www, slash variants, flat files and queries. The production-handler regression also checked 361 redirect sources and 44 unique destinations. |
| CMS serving | All 242 article and work detail/collection routes passed the Replit HTTP layout check, including same-language navigation and reciprocal detail-page switching. In Chrome, 32 checks covered initial responses, hydrated pages and navigation back to a parent. Each state had one canonical, title, description, Open Graph URL, H1 and breadcrumb trail, plus the three expected language alternates. |
| Published documents | 61 PDF URLs and 60 linked text alternatives returned 200 on the public domain with the expected media type. |
| Browser regression | 37 checks across 390 px and 1,440 px, both languages and all three jurisdictions. Checks covered menu focus, Escape, horizontal overflow, language switching the selected contact topic, policy anchors, country credentials and the rotation of both six-item homepage panels. |
| Hierarchy browser checks | 92 page and viewport checks, 28 keyboard journeys and four nested-menu checks passed across Chromium, Firefox and WebKit. Tests used local browsers at 320 to 1,440 CSS pixels. |
| Database defaults | The migration passed in an isolated PostgreSQL runtime. Existing records, overrides and bilingual attribution survived reapplication. A new record received the global defaults. Rollback restored the original defaults. |

[Per-URL HTTP ledger](urls.csv) · [Per-request redirect checks](redirect-checks.csv) · [Browser checks](browser-checks.json) · [SEO validation report](../../artifacts/legal-site/seo-validation-report.md)

The HTTP and browser checks used local production code with a read-only capture of the public CMS collections (58 articles and 61 case studies). Public document checks used the existing live document endpoints. The separate September 2026 editorial comparison still flags 120 service and library pages for missing passages, sources or reading groups from that earlier design. Comparing its output with the preceding migration build found identical findings on all 120 pages. The four global About and Contact routes now pass that comparison.

Publishing the migrated site and applying the database migration are separate release steps. Post-release indexing, backlink recrawls and ranking movements require search-engine observations.
