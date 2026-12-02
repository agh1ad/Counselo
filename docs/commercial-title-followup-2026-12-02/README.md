# Commercial title follow-up — 2 December 2026

Baseline: committed SEO report at 4ec94e69b9d0b9c9bd68ae6e877955b7df1b578a. Inspected title inventory: 1538 non-redirect HTML pages (124 regional practice landings, 1,120 matter guides, 239 editorial/work pages, 55 other pages). No missing or exact duplicate titles in that inventory.

This title-only change proposes 109 distinct replacements (92 practice pages, 17 core/shared pages). All 124 practice landings have a specific commercial or urgent-document task title. Saudi changes refine the four English titles previously identified; the existing Saudi Arabic registry remains intact. The Syria and UAE practice title maps describe the existing services and do not invent location or credential claims. These are editorial search-intent improvements, not independently measured keyword-volume estimates. The existing SEO ownership policy and canonical routes remain unchanged.

Preserved specialized matter, article and case titles: they own narrower informational or legal-task intent. Privacy and terms remain navigational. No universal lawyer suffix, forced title truncation, city expansion or keyword stuffing. The generated before/after CSV compares the proposed titles against the complete baseline; the projected inventory has no exact case-insensitive duplicates. It is not a fresh rendered build or Google SERP measurement.

Verification required before merge/deploy:
- pnpm --filter @workspace/legal-site test
- pnpm --filter @workspace/legal-site typecheck
- pnpm --filter @workspace/legal-site build
- pnpm --filter @workspace/legal-site seo:validate
- Reconcile the new rendered title inventory against title-changes.csv and investigate any difference; check actual title, OG/title, canonical, and hreflang on both language editions.
- Monitor query/page/device CTR after deployment; do not treat titles as guaranteed Google rankings.

The current environment could not clone GitHub to execute the complete build; regression tests are supplied for the repository workflow. No generated validation report or sitemap timestamp has been fabricated.
