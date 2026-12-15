// Local preview with no Google account: serves the built app and the real server function over
// the in-memory sheet from fake-sheets.mjs.   npm run build && node test/preview.mjs
import { readFileSync } from "node:fs";
import http from "node:http";
import "./fake-sheets.mjs";

const { default: handler, sign } = await import("../netlify/functions/api.mjs");
const page = readFileSync(new URL("../dist/index.html", import.meta.url));
const port = Number(process.env.PORT) || 8888;
http
  .createServer(async (req, res) => {
    if (!req.url.startsWith("/swipe-tbr/api")) return res.writeHead(200, { "content-type": "text/html" }).end(page);
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const out = await handler(
      new Request("http://localhost" + req.url, {
        method: req.method,
        headers: req.headers,
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      }),
    );
    res.writeHead(out.status, { "content-type": "application/json" }).end(await out.text());
  })
  .listen(port, () => {
    const base = `http://localhost:${port}/swipe-tbr/#`;
    console.log(`Organiser  ${base}${sign("organiser")}\nClub       ${base}${sign("club")}\nAna        ${base}${sign("m:11")}\nBen        ${base}${sign("m:22")}`);
  });
