# CounselO bilingual site migration

Verified on 3 December 2026 against local production builds based on `a1b55cd4f20d`. The English and Arabic editions now share one homepage, About page and Contact page per language. Country service directories own the geographic search intent. The six local office profile URLs still resolve directly.

## Permanent redirects

Each cell shows the former URL and its destination on `https://counselo-legal.com`. Each of the 18 source URLs returned a server-side 301 followed by a same-language 200. Incoming service-specific Contact links retain their case context and jurisdiction. Bare Contact URLs land on the global contact page.

| Jurisdiction and language | Home | About | Contact |
| --- | --- | --- | --- |
| Saudi Arabia, English | `/sa` → `/sa/services` | `/sa/about` → `/about` | `/sa/contact` → `/contact` |
| Saudi Arabia, Arabic | `/sa/ar` → `/sa/ar/services` | `/sa/ar/about` → `/ar/about` | `/sa/ar/contact` → `/ar/contact` |
| Syria, English | `/syr` → `/syr/services` | `/syr/about` → `/about` | `/syr/contact` → `/contact` |
| Syria, Arabic | `/syr/ar` → `/syr/ar/services` | `/syr/ar/about` → `/ar/about` | `/syr/ar/contact` → `/ar/contact` |
| UAE, English | `/uae` → `/uae/services` | `/uae/about` → `/about` | `/uae/contact` → `/contact` |
| UAE, Arabic | `/uae/ar` → `/uae/ar/services` | `/uae/ar/about` → `/ar/about` | `/uae/ar/contact` → `/ar/contact` |

## Content and search coverage

- Global About brings together the Saudi, Syrian and UAE team information, office profiles, professional credentials and verification links. Global Contact supports the existing phone, WhatsApp and email journeys. Links from a particular service or legal matter carry its jurisdiction, topic and applicable published fee.
- The Syrian directory covers online consultations from abroad, commercial contract review and representation in Syria. It links directly to the contract-review matter and retains the earlier homepage's local coverage and document guidance. The repository's historical search observations include the old Syrian homepage for consultation and contract-review queries in both languages.
- The Saudi directory covers consultation, contract work, disputes and court representation. It distinguishes the free initial discussion from paid written advice and links to the existing Saudi practice and matter pages. The UAE directory covers consultation and representation in the relevant emirate and highlights mainland and free-zone distinctions.
- Existing case studies, legal articles, service URLs and their translations remain available. Stored article-body links and legacy editorial profile and correction URLs resolve to their localized successors. The database migration changes defaults for future records. Existing editorial credits and sources remain intact.

## Verification

| Check | Result |
| --- | --- |
| Sitemap comparison against the Git base | 1,599 entries before and 1,583 after. Exactly 18 retired and two added, `/contact` and `/ar/contact`. |
| Production build and typechecking | The workspace production build passed. Client assets, SSR, API and prerender completed. All 1,522 HTML routes rendered. |
| Regression suites | 310 legal-site tests and 240 API tests passed. |
| Crawlable HTML | All 1,522 canonical pages returned 200 in the local production HTTP crawl. The audit checked initial H1, title, canonical, language, direction, indexability, hreflang, links and JSON-LD. All internal page links and fragment targets resolved. |
| Sitewide SEO validation | 1,522 pages, zero errors and zero warnings. The SEO ledger also reconciled 61 document URLs with zero additional issues. |
| Redirect behavior | All 624 requests passed against the standalone SSR and Replit application entry points. Coverage included GET, HEAD, apex/www, slash variants, flat files and queries. The production-handler regression also checked 345 redirect sources and 44 unique destinations. |
| CMS serving | All 242 article and work detail/collection routes passed the Replit HTTP layout check, including same-language navigation and reciprocal detail-page switching. |
| Published documents | 61 PDF URLs and 60 linked text alternatives returned 200 on the public domain with the expected media type. |
| Browser regression | 33 checks across 390 px and 1,440 px, both languages and all three jurisdictions. Checks covered menu focus, Escape, horizontal overflow, language switching and preservation of the selected contact topic. |
| Database defaults | The migration passed in an isolated PostgreSQL runtime. Existing records, overrides and bilingual attribution survived reapplication. A new record received the global defaults. Rollback restored the original defaults. |

[Per-URL HTTP ledger](urls.csv) · [Per-request redirect checks](redirect-checks.csv) · [Browser checks](browser-checks.json) · [SEO validation report](../../artifacts/legal-site/seo-validation-report.md)

The HTTP and browser checks used local production code with a read-only capture of the public CMS collections (58 articles and 61 case studies). Public document checks used the existing live document endpoints. Publishing the migrated site and applying the database migration are separate release steps. Post-release indexing, backlink recrawls and ranking movements require search-engine observations.
