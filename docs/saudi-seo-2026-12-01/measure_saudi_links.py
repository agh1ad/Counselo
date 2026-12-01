"""Measure distinct incoming Saudi HTML links. Supply a release dist directory or an HTTP origin."""
import argparse
import csv
import gzip
import sys
import time
import xml.etree.ElementTree as ET
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, urlopen

CANONICAL_ORIGIN = "https://counselo-legal.com"


class Anchors(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.page = CANONICAL_ORIGIN + page
        self.targets = set()

    def handle_starttag(self, tag, attrs):
        if tag != "a":
            return
        href = dict(attrs).get("href")
        if href:
            target = urlsplit(urljoin(self.page, href))
            if target.netloc == urlsplit(CANONICAL_ORIGIN).netloc:
                self.targets.add(target.path)


def fetch(url):
    for attempt in range(3):
        try:
            request = Request(url, headers={"Accept-Encoding": "gzip", "User-Agent": "CounselO-site-audit/1.0"})
            with urlopen(request, timeout=30) as response:
                if response.geturl() != url:
                    raise ValueError(f"Noncanonical source redirected: {url}")
                data = response.read()
                if response.headers.get("Content-Encoding") == "gzip":
                    data = gzip.decompress(data)
                return data.decode("utf-8")
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def language(path):
    return "ar" if path == "/sa/ar" or path.startswith("/sa/ar/") else "en"


def matter(path):
    return "/services/" in path and "/" in path.split("/services/", 1)[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--dist", type=Path, help="artifacts/legal-site/dist after a production build")
    source.add_argument("--origin", help="e.g. https://counselo-legal.com or http://127.0.0.1:24597")
    args = parser.parse_args()

    def read(path):
        if args.origin:
            return fetch(args.origin.rstrip("/") + path)
        if path.endswith(".xml"):
            return (args.dist / "public" / path.lstrip("/")).read_text()
        flat_file = path.lstrip("/").replace("/", "-") + ".html"
        return (args.dist / "public" / "__pages" / flat_file).read_text()

    paths = set()
    for child in ET.fromstring(read("/sitemap.xml")).findall("{*}sitemap"):
        file = urlsplit(child.findtext("{*}loc")).path
        for entry in ET.fromstring(read(file)).findall("{*}url"):
            path = urlsplit(entry.findtext("{*}loc")).path
            if path == "/sa" or path.startswith("/sa/"):
                paths.add(path)

    def links(path):
        html = Anchors(path)
        html.feed(read(path))
        return path, html.targets & paths

    incoming = defaultdict(set)
    with ThreadPoolExecutor(max_workers=6) as pool:
        for source_path, targets in pool.map(links, sorted(paths)):
            for target in targets - {source_path}:
                incoming[target].add(source_path)
    writer = csv.writer(sys.stdout)
    writer.writerow(["path", "language", "is_matter", "saudi_inbound", "same_language_inbound", "same_language_matter_inbound"])
    for path in sorted(paths):
        same_language = [p for p in incoming[path] if language(p) == language(path)]
        writer.writerow([path, language(path), int(matter(path)), len(incoming[path]), len(same_language),
                         sum(matter(p) for p in same_language)])


if __name__ == "__main__":
    main()
