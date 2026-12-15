// An in-memory stand-in for the Google Sheets API, used by the tests and the local preview.
import assert from "node:assert/strict";
import crypto from "node:crypto";

const { privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
process.env.TBR_SHEET_ID = "sheet123";
process.env.TBR_SECRET = "test-secret";
process.env.GOOGLE_CLIENT_EMAIL = "bot@example.iam.gserviceaccount.com";
process.env.GOOGLE_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\\n");

export const tabs = [
  { sheetId: 11, title: "Ana" },
  { sheetId: 22, title: "Ben" },
  { sheetId: 90, title: "_config" },
  { sheetId: 91, title: "_pool" },
  { sheetId: 92, title: "_responses" },
];
export const grid = {
  Ana: [
    ["Title", "Author", "Goodreads link", "Genre", "Notes"],
    ["Piranesi", "Susanna Clarke", "https://www.goodreads.com/book/show/1", "", "Short and strange."],
    ["Klara and the Sun", "Kazuo Ishiguro", "https://www.goodreads.com/book/show/5-klara?from_search=true", "Sci-fi", ""],
    ["Dune", "Frank Herbert", "https://www.goodreads.com/book/show/2", "", ""],
    ["", "", "", "", "a row with no title is skipped"],
  ],
  Ben: [
    ["Title", "Author", "Goodreads link", "Genre", "Notes"],
    ["the hitchhiker's guide to the galaxy", "douglas adams", "", "", ""],
    ["Dune: Book One", "Frank Herbert", "https://www.goodreads.com/book/show/99", "", "The first one."],
    ["Olive Kitteridge", "Elizabeth Strout", "", "", "No link."],
  ],
  _config: [["key", "value"], ["name", "Test club"], ["poolCap", 30], ["added", 2], ["merged", 0], ["uncertainMoods", 0]],
  _pool: [
    ["id", "title", "author", "goodreadsUrl", "genre", "mood", "note", "listers", "status", "pickedAt"],
    ["gr1", "Piranesi", "Susanna Clarke", "https://www.goodreads.com/book/show/1", "Fantasy", "gentle", "", '["Ana","Ben"]', "active", ""],
    ["gr2", "Dune", "Frank Herbert", "https://www.goodreads.com/book/show/2", "Science fiction", "tense", "", '["Ben"]', "active", ""],
  ],
  _responses: [["member", "upFor", "notNow", "marks", "read", "updatedAt"]],
};
export const calls = [];
/** What the stand-in for the Claude API answers with, and the requests it received. */
export const claude = { requests: [], books: [] };
const col = (c) => c.charCodeAt(0) - 65;
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url);
  const ok = (body) => new Response(JSON.stringify(body), { status: 200 });
  if (u.host === "oauth2.googleapis.com") return ok({ access_token: "tok", expires_in: 3600 });
  if (u.host === "api.anthropic.com") {
    const body = JSON.parse(init.body ?? (await url.text?.()) ?? "{}");
    claude.requests.push(body);
    return new Response(
      JSON.stringify({
        id: "msg_test", type: "message", role: "assistant", model: body.model, stop_reason: "end_turn", stop_sequence: null,
        content: [{ type: "text", text: JSON.stringify({ books: claude.books }) }],
        usage: { input_tokens: 1, output_tokens: 1 },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  }
  assert.equal(init.headers.authorization, "Bearer tok");
  const path = decodeURIComponent(u.pathname.replace("/v4/spreadsheets/sheet123", ""));
  calls.push(`${init.method || "GET"} ${path}`);
  if (path === "") return ok({ sheets: tabs.map((properties) => ({ properties })) });
  if (path === "/values:batchGet")
    return ok({
      valueRanges: u.searchParams.getAll("ranges").map((r) => {
        const [, tab, from, to] = r.match(/^'?(.*?)'?![A-Z](\d*):[A-Z](\d*)$/);
        const rows = grid[tab.replace(/''/g, "'")] ?? [];
        return { values: rows.slice(Number(from || 1) - 1, to ? Number(to) : rows.length) };
      }),
    });
  const m = path.match(/^\/values\/(\w+)!([A-Z])(\d*):([A-Z])(\d*)(:append)?$/);
  assert.ok(m, "unexpected path " + path);
  const [, tab, c1, r1, , , isAppend] = m;
  if (!init.method || init.method === "GET") return ok({ values: grid[tab].map((r) => [r[col(c1)]]) });
  assert.equal(u.searchParams.get("valueInputOption"), "RAW");
  const { values } = JSON.parse(init.body);
  if (isAppend) grid[tab].push(values[0]);
  else
    values.forEach((cells, n) => {
      const row = (grid[tab][Number(r1) - 1 + n] ??= []);
      cells.forEach((v, i) => v !== null && (row[col(c1) + i] = v));
    });
  return ok({});
};

