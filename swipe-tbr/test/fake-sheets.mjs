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
  _config: [["key", "value"], ["name", "Test club"], ["poolCap", 30], ["added", 2], ["merged", 0], ["uncertainMoods", 0]],
  _pool: [
    ["id", "title", "author", "goodreadsUrl", "genre", "mood", "note", "listers", "status", "pickedAt"],
    ["gr1", "Piranesi", "Susanna Clarke", "https://www.goodreads.com/book/show/1", "Fantasy", "gentle", "", '["Ana","Ben"]', "active", ""],
    ["gr2", "Dune", "Frank Herbert", "https://www.goodreads.com/book/show/2", "Science fiction", "tense", "", '["Ben"]', "active", ""],
  ],
  _responses: [["member", "upFor", "notNow", "marks", "read", "updatedAt"]],
};
export const calls = [];
const col = (c) => c.charCodeAt(0) - 65;
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url);
  const ok = (body) => new Response(JSON.stringify(body), { status: 200 });
  if (u.host === "oauth2.googleapis.com") return ok({ access_token: "tok", expires_in: 3600 });
  assert.equal(init.headers.authorization, "Bearer tok");
  const path = decodeURIComponent(u.pathname.replace("/v4/spreadsheets/sheet123", ""));
  calls.push(`${init.method || "GET"} ${path}`);
  if (path === "") return ok({ sheets: tabs.map((properties) => ({ properties })) });
  if (path === "/values:batchGet")
    return ok({ valueRanges: u.searchParams.getAll("ranges").map((r) => ({ values: grid[r.split("!")[0]] })) });
  const m = path.match(/^\/values\/(\w+)!([A-Z])(\d*):([A-Z])(\d*)(:append)?$/);
  assert.ok(m, "unexpected path " + path);
  const [, tab, c1, r1, , , isAppend] = m;
  if (!init.method || init.method === "GET") return ok({ values: grid[tab].map((r) => [r[col(c1)]]) });
  assert.equal(u.searchParams.get("valueInputOption"), "RAW");
  const { values } = JSON.parse(init.body);
  if (isAppend) grid[tab].push(values[0]);
  else {
    const row = (grid[tab][Number(r1) - 1] ??= []);
    values[0].forEach((v, i) => (row[col(c1) + i] = v));
  }
  return ok({});
};

