"""Validate local links, page metadata and files before deploying to GitHub Pages."""
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
from urllib.robotparser import RobotFileParser
from xml.etree import ElementTree


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.targets = []
        self.ids = set()
        self.h1 = 0
        self.canonical = None
        self.description = None
        self.in_title = False
        self.title = ""
        self.robots = set()
        self.text = path.read_text(encoding="utf-8")
        self.feed(self.text)
        self.close()
        if self.h1 != 1 or not self.description or not self.canonical:
            raise ValueError(f"{path.name} needs one h1, a description and a canonical link")
        metadata = re.findall(r'<script type="application/ld\+json">(.*?)</script>', self.text, re.S)
        if not metadata:
            raise ValueError(f"{path.name} has no structured data")
        for item in metadata:
            json.loads(item)

    def handle_data(self, value):
        if self.in_title:
            self.title += value

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_starttag(self, tag, attrs):
        attr = dict(attrs)
        if tag == "title":
            if self.title:
                raise ValueError(f"Duplicate page title in {self.path.name}")
            self.in_title = True
        if tag == "meta" and attr.get("name", "").lower() in ("robots", "googlebot"):
            self.robots.update(re.split(r"[,\s]+",attr.get("content","").lower()))
        if tag == "h1":
            self.h1 += 1
        if "id" in attr:
            if attr["id"] in self.ids:
                raise ValueError(f"Duplicate id in {self.path.name}")
            self.ids.add(attr["id"])
        if tag == "img" and ("alt" not in attr or not attr.get("src")):
            raise ValueError(f"Missing image metadata in {self.path.name}")
        if tag == "link" and attr.get("rel") == "canonical":
            if self.canonical is not None:
                raise ValueError(f"Multiple canonical links in {self.path.name}")
            self.canonical = attr["href"]
        if tag == "meta" and attr.get("name") == "description":
            self.description = attr["content"]
        for key in ("src", "href"):
            if attr.get(key) and tag != "base":
                self.targets.append(attr[key])


def check(root):
    root = root.resolve()
    pages = {p: Page(p) for p in root.glob("*.html")}
    links = 0
    domain = (root / "CNAME").read_text().strip()
    site = "https://" + domain + "/"
    rules = RobotFileParser()
    rules.parse((root / "robots.txt").read_text(encoding="utf-8").splitlines())
    if site + "sitemap.xml" not in (rules.site_maps() or []):
        raise ValueError("Check the sitemap address in robots.txt")
    titles, descriptions = set(), set()
    for path, page in pages.items():
        url = site if path.name == "index.html" else site + path.name
        if page.canonical != url:
            raise ValueError(f"Wrong canonical link in {path.name}. Expected {url}")
        if path.name != "404.html":
            if page.robots.intersection({"noindex", "none"}) or not rules.can_fetch("Googlebot",url):
                raise ValueError(f"Search indexing blocked on {path.name}")
            for value, seen, field in ((page.title,titles,"title"),(page.description,descriptions,"description")):
                normal = " ".join(value.casefold().split())
                if not normal or normal in seen:
                    raise ValueError(f"Missing or repeated {field} in {path.name}")
                seen.add(normal)
        for target in page.targets:
            ref = urlsplit(target)
            if ref.scheme or ref.netloc:
                if ref.netloc != domain:
                    continue
            dest = root / (unquote(ref.path).lstrip("/") or ("index.html" if ref.netloc else path.name))
            if not dest.is_file() or not dest.resolve().is_relative_to(root):
                raise FileNotFoundError(f"{path.name} links to a missing local file {dest.name}")
            if ref.fragment and dest in pages and unquote(ref.fragment) not in pages[dest].ids:
                raise ValueError(f"Missing anchor in link from {path.name} to {target}")
            links += 1
    for style in (root / "assets").rglob("*.css"):
        for target in re.findall(r'url\(["\']?([^)"\']+)',style.read_text(encoding="utf-8")):
            if not urlsplit(target).scheme and not (style.parent / target).is_file():
                raise FileNotFoundError(f"Missing asset in {style.name}")
    sitemap = ElementTree.parse(root / "sitemap.xml")
    urls = {el.text for el in sitemap.iterfind(".//{*}loc")}
    expected = {page.canonical for page in pages.values() if page.path.name != "404.html"}
    if urls != expected or len(expected) != len(pages)-1:
        raise ValueError("Sitemap and canonical links disagree")
    print(f"Verified {len(pages)} HTML files, {links} local references and {len(urls)} sitemap URLs")


if __name__ == "__main__":
    check(Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1] / "_site")

