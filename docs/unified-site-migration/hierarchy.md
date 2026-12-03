# Bilingual hierarchy audit

After the production build, run the following commands at the repository root.

```sh
python3 scripts/test-site-hierarchy.py
python3 scripts/audit-site-hierarchy.py
```

The audit reads `artifacts/legal-site/dist/audit-route-inventory.json` and the XML sitemap index and child sitemaps in `dist/public`. It reads the homepage from `dist/public/index.html`, the prerendered HTML pages from `dist/public/__pages`, and the work detail snapshots from `dist/audit-pages`. The prerender step captures published CMS records using the repository's existing publication snapshot or its public collection endpoints. Each locale's article and case-study counts must agree with that build's inventory. The XML document entries are counted separately because they are PDF attachments.

[Per-page hierarchy ledger](hierarchy.csv) · [Summary and issue counts](hierarchy-summary.json)

For each homepage, the audit requires one shared WebSite identity whose eight localized `hasPart` IDs match real page entities. It verifies that the homepage contains a crawlable link to each of the seven other sections.

The ledger records each URL, locale, canonical, immediate parent, expected trail, structured trail, visible ancestor links, source HTML file and shortest same-language click depth. On each page the audit checks the landmark, the current-page label and every named ancestor link against the ordered JSON-LD items. Each directory must link to its children in its main content. The ledger distinguishes links in the parent’s main content from links elsewhere in its shared layout. It also checks self-canonicals, language, translation targets, sitemap membership, fragment targets, reachability, same-language incoming links and both directions of each parent–child relationship. A different language version can only contribute a translation link to its corresponding page. It cannot provide a shortcut in the same-language graph.

Hierarchy depth counts steps through the intended parents. Click depth counts the fewest real links from that locale's home, so a direct link to a featured matter can shorten its click depth. Counts include links in navigation, body content and the footer. The parser excludes hidden HTML, unnamed links and `nofollow` edges from reachability. An audit failure exits with status 1 after writing both files. To inspect a separate build without replacing the ledger, pass `--dist /path/to/dist --output /path/to/results`.
