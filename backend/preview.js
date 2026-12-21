// Local review only. Serve a packaged site and the API on the same loopback origin.
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { visitors } from "./server.js";

const root = resolve(process.argv[2]);
const port = Number(process.env.PORT || 4192);
const origin = "http://127.0.0.1:" + port;
const app = visitors({ origin, file: process.env.STAR_DB || ":memory:", writable: true, fallback: serve });
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".pdf": "application/pdf",
  ".woff2": "font/woff2",
};
async function serve(req, res) {
  try {
    const path = decodeURIComponent(new URL(req.url, origin).pathname);
    const file = resolve(root, "." + path + (path.endsWith("/") ? "index.html" : ""));
    if (!file.startsWith(root + sep)) throw Error();
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}
app.server.listen(port, "127.0.0.1", () => console.log(origin));
