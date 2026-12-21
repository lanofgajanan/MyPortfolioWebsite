"""Validate the static portfolio and assemble a fresh directory for review."""
import argparse
import json
from hashlib import sha256
from html.parser import HTMLParser
from pathlib import Path
import re
import shutil
from urllib.parse import urljoin, urlsplit

from preview import ROOT, homepage


PUBLIC = ("index.html", "404.html", "robots.txt", "sitemap.xml", "policies.css",
          "city", "aegis", "privacy", "terms")
ORIGIN = "https://gajanan.dev/"


class References(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.links = set()

    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr in ("src", "href") and value:
                resolved = urlsplit(urljoin(ORIGIN + self.path, value))
                if resolved.netloc == urlsplit(ORIGIN).netloc:
                    self.links.add(resolved.path.lstrip("/") + ("index.html" if resolved.path.endswith("/") else ""))


def check_imports(dest):
    """Check the generated page against the files that would actually ship."""
    page = (dest / "index.html").read_text()
    tag = re.search(r'<script type="importmap">(.*?)</script>', page, re.S)
    if not tag:
        raise ValueError("Missing import map in staged homepage")
    imports = json.loads(tag[1])["imports"]
    expected = {}
    for path in (dest / "city").rglob("*.js"):
        url = "/" + path.relative_to(dest).as_posix()
        expected[url] = url + "?v=" + sha256(path.read_bytes()).hexdigest()[:16]
    expected["three"] = expected["/city/three.js"]
    mismatch = sorted(key for key in expected.keys() | imports.keys()
                      if imports.get(key) != expected.get(key))
    if mismatch:
        raise ValueError(f"Missing or stale staged imports: {mismatch}")
    return len(expected)


def package(dest):
    files = {}
    for item in PUBLIC:
        source = ROOT / item
        for path in source.rglob("*") if source.is_dir() else [source]:
            name = path.relative_to(ROOT)
            if path.is_symlink() or any(part.startswith(".") for part in name.parts):
                raise ValueError(f"Unexpected public file {name}")
            if path.is_file():
                files[name.as_posix()] = path

    required = {name for name in PUBLIC if not (ROOT / name).is_dir()}
    required.update(("privacy/index.html", "terms/index.html", "aegis/index.html",
                     "city/legacy.html", "city/metro/engine/index.js", "city/metro/engine/megacity-worker.js",
                     "city/metro/grid.json", "city/metro/boundary.jpg", "city/metro/resume.html",
                     "city/metro/gajanan-lohar.pdf", "city/metro/skyline.jpg", "city/metro/projects/index.html"))
    projects = ("cyberspace", "evilduck", "wellcheck", "aegis", "ab-kya")
    for article in (*projects, "about", "homelab", "education", "build", "writing", "credential",
                    "email", "interface", "welcome", "not-found", "aegis-site"):
        required.add(f"city/content/{article}.html")
    for project in projects:
        for item in ("index.html", "preview.jpg"):
            required.add(f"city/metro/projects/{project}/{item}")

    for name, path in files.items():
        if name.startswith("city/metro/") and name.endswith(".js") and "/engine/" not in name:
            # Local static imports and lazy imports in the authored Metro modules.
            for spec in re.findall(r"""(?:from\s+|import\s*\(\s*|import\s+)["'](\.{1,2}/[^"']+)["']""", path.read_text()):
                required.add(urlsplit(urljoin(ORIGIN + name, spec)).path.lstrip("/"))
        if name.endswith(".html"):
            refs = References(name)
            refs.feed(path.read_text())
            required.update(refs.links)
    missing = sorted(name for name in required if name not in files or not files[name].stat().st_size)
    if missing:
        raise ValueError(f"Missing or empty assets: {missing}")
    engine, worker = (files["city/metro/engine/" + file].read_bytes().split(b"\n", 1)
                      for file in ("index.js", "megacity-worker.js"))
    version = sha256(engine[1] + worker[1]).hexdigest()[:16]
    if engine[0] != worker[0] or not re.match(rb"// Cyberspace " + version.encode(), engine[0]):
        raise ValueError("Rebuild the matching engine and worker with scripts/sync-city.mjs")

    if dest.is_relative_to(ROOT):
        raise ValueError("Choose an output directory outside the repository")
    dest.mkdir(parents=True, exist_ok=False)
    for name, source in files.items():
        target = dest / name
        target.parent.mkdir(exist_ok=True, parents=True)
        if name == "index.html":
            target.write_bytes(homepage())
        else:
            shutil.copyfile(source, target)
    count = check_imports(dest)
    print(f"Checked and staged {len(files)} files and {count} imports with engine {version} at {dest}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    package(parser.parse_args().output.resolve())
