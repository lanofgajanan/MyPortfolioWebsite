#!/usr/bin/env python3

"""Serve the portfolio preview and print the URL to open."""
import argparse
import errno
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def homepage():
    html = (ROOT / "index.html").read_text()
    # A fresh address also bypasses entries cached by the former static server.
    # Include route data in the entry revision: tour.js passes it to JSON fetches.
    assets = sorted(p for p in (ROOT / "city").rglob("*") if p.is_file())
    digest = sha256()
    imports = {}
    for path in assets:
        url = "/" + path.relative_to(ROOT).as_posix()
        revision = sha256(path.read_bytes()).hexdigest()[:16]
        digest.update((url + revision).encode())
        if path.suffix == ".js":
            imports[url] = url + "?v=" + revision
    imports["three"] = imports["/city/three.js"]
    html = re.sub(r'(<script type="importmap">).*?(</script>)',
                  lambda m: m[1] + json.dumps({"imports": imports}) + m[2], html, flags=re.S)
    return re.sub(r'((?:src|href)="/city/(?:tour\.js|tour\.css|metro/main\.js|metro/metro\.css|metro/exhibits\.css|project-gallery\.css))(?:\?v=[^"]*)?"',
                  lambda m: m[1] + "?v=" + digest.hexdigest()[:16] + '"', html).encode()


class Preview(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_head(self):
        path = urlsplit(self.path).path
        if path in ("/", "/index.html"):
            data = homepage()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return BytesIO(data)
        resource = Path(self.translate_path(self.path)).resolve()
        if not resource.is_relative_to(ROOT):
            self.send_error(404)
            return None
        parts = resource.relative_to(ROOT).parts
        if (not parts or parts[0] not in {"city", "aegis", "privacy", "terms", "policies.css", "robots.txt", "sitemap.xml", "404.html"}
                or any(part.startswith(".") for part in parts)):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)
        return None


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1", help="bind address (default: 127.0.0.1)")
    parser.add_argument(
        "--port", type=int, default=os.environ.get("PORT", "0"),
        help="port (default: PORT, or 0 to let the OS pick a free port)",
    )
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("--port must be between 0 and 65535")

    try:
        server = ThreadingHTTPServer((args.host, args.port), partial(Preview, directory=ROOT))
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        parser.exit(
            1,
            f"Port {args.port} is already in use. "
            "Use --port 0 to let the OS choose a free port.\n",
        )

    with server:
        browser_host = "localhost" if args.host in {"127.0.0.1", "0.0.0.0"} else args.host
        print(f"Portfolio preview running at http://{browser_host}:{server.server_port}/", flush=True)
        server.serve_forever()
