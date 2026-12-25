// A small local web server for previewing the site: node tools/serve.mjs [port]
// It only answers this computer, and never serves private or hidden files.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";

const port = Number(process.argv[2]) || 8000;
const root = new URL("../", import.meta.url);
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
};

createServer(async (request, response) => {
  // URL parsing removes any "../", so requests can't leave the project folder.
  const path = new URL(request.url, "http://localhost").pathname;
  const name = path === "/" ? "/index.html" : path;
  const type = TYPES[extname(name)];
  if (!type || name.includes("/.") || name.includes("%")) { response.writeHead(404).end(); return; }
  try {
    const body = await readFile(new URL("." + name, root));
    // no-store: a refresh always shows the latest edit.
    response.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log(`Open http://localhost:${port}`));
