"""Focused negative controls for the raw-HTML hierarchy audit."""
import importlib.util
import json
import sys
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("hierarchy_audit", Path(__file__).with_name("audit-site-hierarchy.py"))
audit = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = audit
spec.loader.exec_module(audit)


class HierarchyTest(unittest.TestCase):
    def test_physical_prefixes_and_conceptual_parents(self):
        for route, trail in [
            ("/blog/ar/case", ["/ar", "/ar/legal-library", "/blog/ar", "/blog/ar/case"]),
            ("/ar/our-work/case", ["/ar", "/ar/our-work", "/ar/our-work/case"]),
            ("/sa/about/firm", ["/", "/about", "/sa/about/firm"]),
            ("/sa/ar/services/contracts/matter", ["/ar", "/sa/ar/services", "/sa/ar/services/contracts", "/sa/ar/services/contracts/matter"]),
        ]:
            self.assertEqual(audit.hierarchy(route)[1], trail)

    def test_language_pairs_preserve_the_jurisdiction_collection_and_record(self):
        for english, arabic in [
            ("/blog", "/blog/ar"), ("/blog/en/post", "/blog/ar/post"),
            ("/syr/services/contracts/case", "/syr/ar/services/contracts/case"),
            ("/sa/about/firm", "/sa/ar/about/firm"), ("/our-work/case", "/ar/our-work/case"),
            ("/", "/ar"), ("/contact", "/ar/contact"),
        ]:
            self.assertEqual(audit.translated_route(english), arabic)
            self.assertEqual(audit.translated_route(arabic), english)

    def test_homepage_parts_match_the_localized_links_and_destination_entities(self):
        home = "/ar"
        sections = audit.homepage_sections(home)
        site = {"@id": audit.BASE + "/#website", "hasPart": [{"@id": audit.BASE + s + "#webpage"} for s in sections]}
        ids = {s: {audit.BASE + s + "#webpage"} for s in sections}
        links = set(sections) - {home}
        self.assertEqual(audit.audit_homepage(home, [site], ids, links), [])
        self.assertIn("expected one WebSite, found 2", audit.audit_homepage(home, [site, site], ids, links))
        wrong = {**site, "hasPart": site["hasPart"][:-1] + [{"@id": audit.BASE + "/our-work#webpage"}]}
        self.assertTrue(any("hasPart" in issue for issue in audit.audit_homepage(home, [wrong], ids, links)))
        self.assertIn("homepage lacks a crawlable section link: /ar/our-work",
                      audit.audit_homepage(home, [site], ids, links - {"/ar/our-work"}))
        self.assertIn("homepage section has no matching canonical page entity: /ar",
                      audit.audit_homepage(home, [site], {**ids, home: set()}, links))

    def test_language_switch_is_never_a_shortcut(self):
        graph = {"/": {"/ar", "/blog"}, "/blog": {"/blog/en/post"}, "/ar": {"/about"}, "/blog/en/post": set()}
        self.assertEqual(audit.distances(graph, "/"), {"/": 0, "/blog": 1, "/blog/en/post": 2})

    def test_visible_trail_must_match_structured_and_canonical_path(self):
        def audit_fixture(home='/', title="About", home_position=1, second_nav="", hidden=""):
            items = [{"@type": "ListItem", "position": pos, "name": name, "item": audit.BASE + path}
                     for pos, name, path in [(home_position, "Home", "/"), (2, "About", "/about")]]
            schema = {"@graph": [{"@type": "BreadcrumbList", "itemListElement": items}]}
            doc = audit.Document()
            doc.feed(f'<html lang="en"><head><link rel="canonical" href="{audit.BASE}/about">'
                     f'<script type="application/ld+json">{json.dumps(schema)}</script></head><body>'
                     f'<nav aria-label="Breadcrumb" {hidden}><a href="{home}">Home</a>'
                     f'<span aria-current="page">{title}</span></nav>{second_nav}</body></html>')
            return audit.audit_trails(doc, "/about", ["/", "/about"])[0]
        self.assertEqual(audit_fixture(), [])
        self.assertIn("visible parent chain mismatch", audit_fixture(home="/ar"))
        self.assertIn("visible and structured breadcrumb labels differ", audit_fixture(title="Team"))
        self.assertIn("invalid breadcrumb position, type or label", audit_fixture(home_position=2))
        self.assertIn("expected one visible breadcrumb, found 2", audit_fixture(second_nav='<nav aria-label="Breadcrumb"></nav>'))
        self.assertIn("expected one visible breadcrumb, found 0", audit_fixture(hidden="hidden"))

    def test_hidden_links_and_bootstrap_text_are_not_graph_edges(self):
        doc = audit.Document()
        doc.feed('<div hidden><a href="/missing">Ghost</a></div><script>{"href":"/about"}</script>'
                 '<a href="/contact"><img alt="Contact"></a><a href="/ar" rel="nofollow">ع</a>')
        self.assertEqual([(a.href, a.name(), a.nofollow) for a in doc.anchors],
                         [("/contact", "Contact", False), ("/ar", "ع", True)])


if __name__ == "__main__":
    unittest.main()
