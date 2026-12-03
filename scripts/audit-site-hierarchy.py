"""Audit the full bilingual hierarchy in production prerender output (Python 3.10+).

Run after pnpm run build. Work detail HTML comes from the build's audit-pages
snapshots of the same published CMS inventory, never from a fallback homepage.
"""
import argparse
import csv
import json
import re
import sys
from collections import Counter, defaultdict, deque
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://counselo-legal.com"
BREADCRUMB_LABELS = {"Breadcrumb", "مسار التنقل", "مسار الصفحة"}
VOID_TAGS = set("area base br col embed hr img input link meta param source track wbr".split())
SITEMAP_NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def language(route):
    return "ar" if "ar" in route.split("/") else "en"


def hierarchy(route):
    """Independent visitor hierarchy; physical legacy URL prefixes may differ."""
    root = "/ar" if language(route) == "ar" else "/"
    prefix = root.rstrip("/")
    if route == root:
        return "homepage", [root]
    regional = re.fullmatch(r"(/(?:sa|syr|uae)(?:/ar)?/services)(?:/([^/]+))?(?:/([^/]+))?", route)
    if regional:
        directory, practice, matter = regional.groups()
        trail = [root, directory]
        if practice:
            trail.append(directory + "/" + practice)
        if matter:
            trail.append(route)
        return ["country directory", "practice", "matter"][len(trail) - 2], trail
    if re.fullmatch(r"/(?:sa|syr|uae)(?:/ar)?/about/[^/]+", route):
        return "office profile", [root, prefix + "/about", route]
    if route == prefix + "/legal-library":
        return "legal library", [root, route]
    blog = "/blog/ar" if root == "/ar" else "/blog"
    if route == blog:
        return "article directory", [root, prefix + "/legal-library", route]
    if re.fullmatch(r"/blog/(?:en|ar)/[^/]+", route):
        return "article", [root, prefix + "/legal-library", blog, route]
    work = prefix + "/our-work"
    if route == work:
        return "work directory", [root, route]
    if re.fullmatch(r"(?:/ar)?/our-work/[^/]+", route):
        return "work", [root, work, route]
    known_globals = {"about", "contact", "urgent-legal-assistance", "privacy-and-terms", "uae-syria-legal-consultation"}
    if route.removeprefix(prefix + "/") in known_globals:
        return "global", [root, route]
    return "unclassified", [root, route]


def translated_route(route):
    if route in {"/blog", "/blog/ar"}:
        return "/blog" if route == "/blog/ar" else "/blog/ar"
    article = re.fullmatch(r"/blog/(ar|en)/(.+)", route)
    if article:
        return "/blog/" + ("en" if article[1] == "ar" else "ar") + "/" + article[2]
    country = re.fullmatch(r"(/(?:sa|syr|uae))(/ar)?(/.+)", route)
    if country:
        return country[1] + ("" if country[2] else "/ar") + country[3]
    if route == "/ar":
        return "/"
    if route == "/":
        return "/ar"
    return route[3:] if route.startswith("/ar/") else "/ar" + route


def normalized(text):
    return " ".join(text.split())


@dataclass
class Anchor:
    href: str
    label: str
    hreflang: str
    nofollow: bool
    main: bool
    text: list = field(default_factory=list)

    def name(self):
        return normalized(self.label or "".join(self.text))


@dataclass
class Trail:
    label: str
    ancestors: list = field(default_factory=list)
    current: list = field(default_factory=list)


@dataclass
class Frame:
    tag: str
    hidden: bool
    main: bool
    trail: Trail | None
    anchor: Anchor | None
    current: list | None


class Document(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.frames = []
        self.anchors = []
        self.trails = []
        self.structured = []
        self.websites = []
        self.webpage_ids = set()
        self.errors = []
        self.ids = set()
        self.canonicals = []
        self.lang = ""
        self.alternates = defaultdict(list)
        self.json_text = None
        self.noindex = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "")
        if tag == "link":
            rel = a.get("rel", "").lower().split()
            if "canonical" in rel:
                self.canonicals.append(a.get("href", ""))
            if "alternate" in rel and "hreflang" in a:
                self.alternates[a["hreflang"]].append(a.get("href", ""))
        if tag == "meta" and a.get("name", "").lower() in {"robots", "googlebot"}:
            self.noindex |= bool(re.search(r"\b(noindex|none)\b", a.get("content", "").lower()))
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "a" and "name" in a:
            self.ids.add(a["name"])
        if tag == "script" and a.get("type", "").lower() == "application/ld+json":
            self.json_text = []

        previous = self.frames[-1] if self.frames else None
        hidden = bool(previous and previous.hidden) or tag in {"script", "noscript", "template", "style"}
        hidden |= "hidden" in a or a.get("aria-hidden") == "true" or bool(re.search(r"(display:\s*none|visibility:\s*hidden)", a.get("style", ""), re.I))
        main = tag == "main" or bool(previous and previous.main)
        trail = previous.trail if previous else None
        anchor = previous.anchor if previous else None
        current = previous.current if previous else None
        if not hidden:
            if tag == "nav" and a.get("aria-label") in BREADCRUMB_LABELS:
                trail = Trail(a["aria-label"])
                self.trails.append(trail)
            if trail and a.get("aria-current") == "page":
                current = []
                trail.current.append(current)
            if tag == "a" and a.get("href"):
                anchor = Anchor(a["href"], a.get("aria-label", ""), a.get("hreflang", ""), "nofollow" in a.get("rel", "").lower().split(), main)
                self.anchors.append(anchor)
                if trail and current is None:
                    trail.ancestors.append(anchor)
            if tag == "img" and anchor and a.get("alt"):
                anchor.text.append(a["alt"])
        if tag not in VOID_TAGS:
            self.frames.append(Frame(tag, hidden, main, trail, anchor, current))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID_TAGS:
            self.handle_endtag(tag)

    def handle_data(self, text):
        if self.json_text is not None:
            self.json_text.append(text)
        if self.frames and not self.frames[-1].hidden:
            frame = self.frames[-1]
            if frame.anchor:
                frame.anchor.text.append(text)
            if frame.current is not None:
                frame.current.append(text)

    def handle_endtag(self, tag):
        if tag == "script" and self.json_text is not None:
            try:
                data = json.loads("".join(self.json_text))
                self.collect_schema(data)
            except (TypeError, ValueError):
                self.errors.append("malformed JSON-LD")
            self.json_text = None
        for i in range(len(self.frames) - 1, -1, -1):
            if self.frames[i].tag == tag:
                del self.frames[i:]
                break

    def collect_schema(self, data):
        if isinstance(data, list):
            for child in data:
                self.collect_schema(child)
        elif isinstance(data, dict):
            types = data.get("@type", [])
            types = types if isinstance(types, list) else [types]
            if "WebSite" in types:
                self.websites.append(data)
            if any(isinstance(t, str) and t.endswith("Page") for t in types) and isinstance(data.get("@id"), str):
                self.webpage_ids.add(data["@id"])
            if "BreadcrumbList" in types:
                self.structured.append(data)
            for child in data.values():
                if isinstance(child, (list, dict)):
                    self.collect_schema(child)


def audit_trails(doc, route, expected):
    issues = list(doc.errors)
    paths, visible_paths = [], []
    if doc.canonicals != [BASE + route]:
        issues.append("canonical does not identify this URL")
    if doc.lang != language(route):
        issues.append("HTML language mismatch")
    if doc.noindex:
        issues.append("canonical page marked noindex")
    if len(expected) == 1:
        if doc.structured or doc.trails:
            issues.append("unexpected homepage breadcrumb")
        return issues, paths, visible_paths
    if len(doc.structured) != 1:
        issues.append(f"expected one BreadcrumbList, found {len(doc.structured)}")
    names = []
    if len(doc.structured) == 1:
        items = doc.structured[0].get("itemListElement", [])
        if not isinstance(items, list) or not all(isinstance(i, dict) for i in items):
            issues.append("invalid BreadcrumbList items")
            items = []
        for position, item in enumerate(items, 1):
            url = item.get("item")
            if isinstance(url, dict):
                url = url.get("@id")
            paths.append(url.removeprefix(BASE) if isinstance(url, str) and url.startswith(BASE + "/") else str(url))
            names.append(normalized(str(item.get("name", ""))))
            if item.get("@type") != "ListItem" or item.get("position") != position or not names[-1]:
                issues.append("invalid breadcrumb position, type or label")
            if position <= len(expected) and url != BASE + expected[position - 1]:
                issues.append("structured item is not its expected canonical URL")
        if paths != expected:
            issues.append("structured parent chain mismatch")
        if names and names[0] != ("الرئيسية" if language(route) == "ar" else "Home"):
            issues.append("homepage breadcrumb label does not match the locale")
        for path, name in zip(paths, names):
            directory = re.fullmatch(r"/(sa|syr|uae)(?:/ar)?/services", path)
            if directory:
                localized_names = {"sa": ("Saudi", "سعود"), "syr": ("Syria", "سوري"), "uae": ("Emirates|UAE", "إمارات")}
                pattern = localized_names[directory[1]][language(route) == "ar"]
                if not re.search(pattern, name, re.I):
                    issues.append("directory breadcrumb does not name its jurisdiction")
    if len(doc.trails) != 1:
        issues.append(f"expected one visible breadcrumb, found {len(doc.trails)}")
    else:
        trail = doc.trails[0]
        if trail.label != ("مسار التنقل" if language(route) == "ar" else "Breadcrumb"):
            issues.append("breadcrumb landmark label mismatch")
        for a in trail.ancestors:
            url = urljoin(BASE + route, a.href)
            visible_paths.append(url.removeprefix(BASE) if url.startswith(BASE + "/") else url)
            if not a.name() or a.nofollow:
                issues.append("breadcrumb ancestor link is unnamed or nofollow")
        if visible_paths != expected[:-1]:
            issues.append("visible parent chain mismatch")
        current = [normalized("".join(t)) for t in trail.current]
        if len(current) != 1 or not current[0]:
            issues.append("expected one visible current-page label")
        if names and [a.name() for a in trail.ancestors] + current != names:
            issues.append("visible and structured breadcrumb labels differ")
    return issues, paths, visible_paths


def homepage_sections(home):
    prefix = home.rstrip("/")
    return [home, prefix + "/about", prefix + "/contact",
            *(f"/{region}{prefix}/services" for region in ("sa", "syr", "uae")),
            prefix + "/legal-library", prefix + "/our-work"]


def audit_homepage(home, websites, page_ids, links):
    expected = homepage_sections(home)
    expected_ids = {BASE + path + "#webpage" for path in expected}
    issues = []
    if len(websites) != 1:
        issues.append(f"expected one WebSite, found {len(websites)}")
    else:
        site = websites[0]
        if site.get("@id") != BASE + "/#website":
            issues.append("incorrect shared WebSite identity")
        parts = site.get("hasPart")
        actual = [entry["@id"] for entry in parts if isinstance(entry, dict) and isinstance(entry.get("@id"), str)] if isinstance(parts, list) else []
        if (not isinstance(parts, list) or len(parts) != len(expected)
                or set(actual) != expected_ids):
            issues.append("WebSite.hasPart must identify the eight localized canonical pages exactly once")
    for path in expected:
        if BASE + path + "#webpage" not in page_ids.get(path, set()):
            issues.append("homepage section has no matching canonical page entity: " + path)
        if path != home and path not in links:
            issues.append("homepage lacks a crawlable section link: " + path)
    return issues


def read_sitemap(public):
    index = ElementTree.parse(public / "sitemap.xml")
    pages, documents = [], []
    for child in index.findall(f"{SITEMAP_NS}sitemap/{SITEMAP_NS}loc"):
        name = urlsplit(child.text).path.lstrip("/")
        for loc in ElementTree.parse(public / name).findall(f"{SITEMAP_NS}url/{SITEMAP_NS}loc"):
            if re.fullmatch(r"https://counselo-legal\.com/documents/[^/?#]+\.pdf", loc.text):
                documents.append(loc.text)
            else:
                pages.append(loc.text)
    return pages, documents


def distances(graph, root):
    depths = {root: 0}
    todo = deque([root])
    while todo:
        page = todo.popleft()
        for neighbor in graph[page]:
            if neighbor not in depths and language(neighbor) == language(root):
                depths[neighbor] = depths[page] + 1
                todo.append(neighbor)
    return depths


def audit(dist, output):
    inventory = json.loads((dist / "audit-route-inventory.json").read_text())
    routes = set(inventory["routes"])
    if not routes or not {"/", "/ar"} <= routes:
        raise ValueError("Build inventory must contain both locale homes")
    sitemap, documents = read_sitemap(dist / "public")
    global_issues = []
    if len(routes) != len(inventory["routes"]):
        global_issues.append("duplicate build route")
    if len(sitemap) != len(set(sitemap)):
        global_issues.append("duplicate sitemap HTML URL")
    extra = set(sitemap) - {BASE + r for r in routes}
    if extra:
        global_issues.append("sitemap pages missing from build inventory: " + ", ".join(sorted(extra)))
    sitemap = set(sitemap)
    stats = Counter()
    graph = defaultdict(set)
    main_links = defaultdict(set)
    incoming = Counter()
    ids = {}
    page_ids = {}
    homepage_websites = {}
    fragments = defaultdict(set)
    issues = defaultdict(list)
    rows = {}
    for route in sorted(routes):
        family, expected = hierarchy(route)
        stats[family] += 1
        if family == "unclassified":
            issues[route].append("missing hierarchy rule")
        if BASE + route not in sitemap:
            issues[route].append("missing from sitemap")
        if family == "work":
            file = dist / "audit-pages" / (route.strip("/").replace("/", "-") + ".html")
        elif route == "/":
            file = dist / "public/index.html"
        else:
            file = dist / "public/__pages" / (route.strip("/").replace("/", "-") + ".html")
        doc = Document()
        if file.is_file():
            doc.feed(file.read_text())
            doc.close()
        else:
            issues[route].append("missing production HTML")
        trail_issues, structured, visible = audit_trails(doc, route, expected)
        issues[route].extend(trail_issues)
        alternate_language = "en" if language(route) == "ar" else "ar"
        translation = translated_route(route)
        paired_locales = {name.split("-")[0] for name, urls in doc.alternates.items()
                          if BASE + translation in urls}
        if translation not in routes or alternate_language not in paired_locales:
            issues[route].append("canonical translation missing from route inventory or hreflang")
        has_switch = False
        ids[route] = doc.ids
        page_ids[route] = doc.webpage_ids
        if family == "homepage":
            homepage_websites[route] = doc.websites
        for anchor in doc.anchors:
            parsed = urlsplit(urljoin(BASE + route, anchor.href))
            if parsed.netloc not in {"counselo-legal.com", "www.counselo-legal.com"}:
                continue
            path = parsed.path or "/"
            if path not in routes:
                if re.search(r"\.[a-zA-Z0-9]{1,6}$", path) or path.startswith(("/api/", "/documents/", "/resources/")):
                    continue
                issues[route].append("unlisted internal page link: " + path)
                continue
            if parsed.netloc != "counselo-legal.com" or parsed.scheme != "https":
                issues[route].append("noncanonical internal origin: " + parsed.netloc)
            if parsed.fragment:
                fragments[route].add((path, unquote(parsed.fragment)))
            if path == route or anchor.nofollow or not anchor.name():
                continue
            if language(path) != language(route):
                if path == translation and anchor.hreflang == alternate_language:
                    has_switch = True
                else:
                    issues[route].append("wrong-locale page link: " + path)
                continue
            graph[route].add(path)
            if anchor.main:
                main_links[route].add(path)
        if not has_switch:
            issues[route].append("no crawlable link to same-page translation")
        for path in graph[route]:
            incoming[path] += 1
        rows[route] = {
            "url": route, "language": language(route), "family": family,
            "canonical": " | ".join(doc.canonicals), "parent": expected[-2] if len(expected) > 1 else "",
            "hierarchy_depth": len(expected) - 1, "expected_trail": " > ".join(expected),
            "structured_trail": " > ".join(structured), "visible_ancestor_links": " > ".join(visible),
            "html_source": str(file.relative_to(dist)),
        }
    for family, key in [("article", "blogRecords"), ("work", "workRecords")]:
        for lang in ["en", "ar"]:
            observed = sum(r["family"] == family and r["language"] == lang for r in rows.values())
            if observed != inventory[key]:
                global_issues.append(f"{lang} {family} count {observed} differs from published snapshot {inventory[key]}")
    for home, websites in homepage_websites.items():
        issues[home].extend(audit_homepage(home, websites, page_ids, graph[home]))
    depths = {**distances(graph, "/"), **distances(graph, "/ar")}
    by_issue = Counter()
    for route, row in rows.items():
        parent = row["parent"]
        if parent and route not in graph[parent]:
            issues[route].append("parent lacks a direct crawlable child link")
        if parent and rows.get(parent, {}).get("family") in {"country directory", "practice", "article directory", "work directory", "legal library"} and route not in main_links[parent]:
            issues[route].append("parent directory lacks a main-content child link")
        if parent and parent not in graph[route]:
            issues[route].append("child lacks a direct crawlable parent link")
        if incoming[route] == 0:
            issues[route].append("no same-language incoming link")
        if route not in depths:
            issues[route].append("unreachable from locale home")
        for target, fragment in sorted(fragments[route]):
            if fragment not in ids.get(target, set()) and not fragment.startswith(":~:text="):
                issues[route].append("unresolved fragment link: " + target + "#" + fragment)
        problems = sorted(set(issues[route]))
        by_issue.update(p.split(": ")[0] for p in problems)
        row.update(home_click_depth=depths.get(route), incoming_pages=incoming[route], outgoing_pages=len(graph[route]),
                   parent_links_to_child=route in graph[parent] if parent else "",
                   parent_main_links_to_child=route in main_links[parent] if parent else "",
                   child_links_to_parent=parent in graph[route] if parent else "", issues=" | ".join(problems))
    summary = {
        "canonical_html_pages": len(routes), "sitemap_html_pages": len(sitemap), "sitemap_documents": len(documents),
        "cms_articles": inventory["blogRecords"], "cms_work_records": inventory["workRecords"],
        "dynamic_work_snapshots": stats["work"], "families": dict(sorted(stats.items())),
        "homepage_has_part_page_ids_checked": sum(len(homepage_sections(home)) for home in homepage_websites),
        "canonical_parent_child_edges": len(routes) - 2,
        "same_language_directed_edges": sum(map(len, graph.values())),
        "reachable_from_own_home": {lang: sum(k in depths and language(k) == lang for k in routes) for lang in ("en", "ar")},
        "home_click_depth": dict(sorted(Counter(depths.values()).items())),
        "orphan_pages": sum(incoming[r] == 0 for r in routes),
        "pages_with_issues": sum(bool(row["issues"]) for row in rows.values()),
        "issues": dict(sorted(by_issue.items())), "inventory_errors": global_issues,
    }
    output.mkdir(parents=True, exist_ok=True)
    with (output / "hierarchy.csv").open("w", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=next(iter(rows.values())).keys(), lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows.values())
    (output / "hierarchy-summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n")
    return summary


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, default=ROOT / "artifacts/legal-site/dist")
    parser.add_argument("--output", type=Path, default=ROOT / "docs/unified-site-migration")
    args = parser.parse_args()
    result = audit(args.dist, args.output)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    sys.exit(1 if result["inventory_errors"] or result["pages_with_issues"] else 0)
