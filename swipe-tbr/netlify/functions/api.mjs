// The club's server: one Netlify function in front of the club's Google Sheet.
// The browser sends a link token; this function works out whose link it is, then reads or
// writes the sheet with a Google service account. Google credentials never reach the browser.
//
// Sheet layout: one tab per member (books they list), plus three tabs this app owns:
//   _config     key | value                      name, poolCap, lastSync, added, merged, uncertainMoods, rev.<tabId>
//   _pool       id | title | author | goodreadsUrl | genre | mood | note | listers | status | pickedAt
//   _responses  member | upFor | notNow | marks | read | updatedAt      (JSON in the middle four)
import crypto from "node:crypto";

const env = (k) => globalThis.Netlify?.env?.get?.(k) ?? process.env[k] ?? "";
const API = "https://sheets.googleapis.com/v4/spreadsheets/";
const b64u = (v) => Buffer.from(v).toString("base64url");
const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

/* ---------- Google ---------- */
let access = { value: "", exp: 0 };
async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (access.value && access.exp - 60 > now) return access.value;
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64u(
    JSON.stringify({
      iss: env("GOOGLE_CLIENT_EMAIL"),
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const key = env("GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  const sig = crypto.sign("RSA-SHA256", Buffer.from(`${head}.${claim}`), key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${head}.${claim}.${sig}`,
    }),
  });
  if (!res.ok) throw new Error("google auth " + res.status);
  const d = await res.json();
  access = { value: d.access_token, exp: now + (d.expires_in || 3600) };
  return access.value;
}
async function sheets(path, method = "GET", body) {
  const res = await fetch(API + env("TBR_SHEET_ID") + path, {
    method,
    headers: {
      authorization: "Bearer " + (await accessToken()),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`sheets ${res.status} ${method} ${path.split("?")[0]}`);
  return res.json();
}
const enc = encodeURIComponent;
const put = (range, values) => sheets(`/values/${enc(range)}?valueInputOption=RAW`, "PUT", { values });
const append = (range, values) =>
  sheets(`/values/${enc(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, "POST", { values });
/** 1-based row whose column A equals key (the header row is skipped), or 0. Always a fresh read. */
async function rowOf(tab, key) {
  const r = await sheets(`/values/${enc(tab + "!A:A")}?valueRenderOption=UNFORMATTED_VALUE`);
  const i = (r.values || []).findIndex((x, n) => n > 0 && String(x[0] ?? "") === key);
  return i < 0 ? 0 : i + 1;
}

/* ---------- links ---------- */
// A token is derived from the secret, the sheet and what the link is for. Nothing is stored:
// changing TBR_SECRET replaces every link; raising rev.<tabId> in _config replaces one member's.
export const sign = (kind, rev = 0) =>
  b64u(crypto.createHmac("sha256", env("TBR_SECRET")).update(`${env("TBR_SHEET_ID")}|${kind}|${rev}`).digest()).slice(0, 22);
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
function who(tok, s) {
  if (!tok) return null;
  if (same(tok, s.tokens.organiser)) return { role: "organiser", me: "" };
  if (same(tok, s.tokens.club)) return { role: "club", me: "" };
  for (const [name, t] of Object.entries(s.tokens.members)) if (same(tok, t)) return { role: "member", me: name };
  return null;
}

/* ---------- reading the sheet ---------- */
const parse = (v, d) => {
  try {
    const x = JSON.parse(String(v ?? ""));
    return x === null || typeof x !== typeof d || Array.isArray(x) !== Array.isArray(d) ? d : x;
  } catch {
    return d;
  }
};
let cache = { at: 0, data: null };
async function load(fresh = false) {
  if (!fresh && cache.data && Date.now() - cache.at < 5000) return cache.data;
  const q = ["_config!A:B", "_pool!A:J", "_responses!A:F"].map((r) => "ranges=" + enc(r)).join("&");
  const [meta, vals] = await Promise.all([
    sheets("?fields=" + enc("sheets.properties(sheetId,title)")),
    sheets("/values:batchGet?valueRenderOption=UNFORMATTED_VALUE&" + q),
  ]);
  const tabs = meta.sheets.map((x) => x.properties).filter((p) => !String(p.title).startsWith("_"));
  const [cfgRows, poolRows, respRows] = vals.valueRanges.map((r) => r.values || []);

  const cfg = {};
  cfgRows.forEach((r, i) => {
    if (i > 0 && r[0] !== undefined && r[0] !== "") cfg[String(r[0])] = { value: r[1], row: i + 1 };
  });
  const num = (k) => Number(cfg[k]?.value) || 0;
  const members = tabs.map((t) => String(t.title));
  const club = {
    name: String(cfg.name?.value ?? "Book club"),
    members,
    poolCap: num("poolCap") || 30,
    lastSync: String(cfg.lastSync?.value ?? ""),
    syncReport: cfg.added ? { added: num("added"), merged: num("merged"), uncertainMoods: num("uncertainMoods") } : null,
  };

  const books = {};
  const bookRow = {};
  poolRows.forEach((r, i) => {
    const id = String(r[0] ?? "").trim();
    if (i === 0 || !id) return;
    bookRow[id] = i + 1;
    books[id] = {
      title: String(r[1] ?? ""),
      author: String(r[2] ?? ""),
      goodreadsUrl: String(r[3] ?? ""),
      genre: String(r[4] || "Other"),
      mood: String(r[5] ?? ""),
      note: String(r[6] ?? ""),
      listers: parse(r[7], []).filter((x) => typeof x === "string"),
      status: String(r[8] || "active"),
      pickedAt: String(r[9] ?? ""),
    };
  });

  const prefs = {};
  respRows.forEach((r, i) => {
    const name = String(r[0] ?? "");
    if (i === 0 || !members.includes(name)) return;
    prefs[name] = {
      upFor: parse(r[1], []),
      notNow: parse(r[2], []),
      marks: parse(r[3], {}),
      read: parse(r[4], {}),
      updatedAt: String(r[5] ?? ""),
    };
  });

  const tokens = { club: sign("club"), organiser: sign("organiser"), members: {} };
  const tabId = {};
  for (const t of tabs) {
    tabId[String(t.title)] = t.sheetId;
    tokens.members[String(t.title)] = sign("m:" + t.sheetId, num("rev." + t.sheetId));
  }
  cache = { at: Date.now(), data: { club, books, bookRow, prefs, cfg, tokens, tabId } };
  return cache.data;
}
async function setConfig(s, key, value) {
  const row = s.cfg[key]?.row || (await rowOf("_config", key));
  if (row) await put(`_config!A${row}:B${row}`, [[key, value]]);
  else await append("_config!A:B", [[key, value]]);
}

/* ---------- what a member may save ---------- */
function cleanPrefs(p, s) {
  const tags = (v) =>
    Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.length <= 40))].slice(0, 40) : [];
  const map = (v, ok) => {
    const out = {};
    if (v && typeof v === "object" && !Array.isArray(v))
      for (const [k, x] of Object.entries(v)) if (Object.hasOwn(s.books, k) && ok(x)) out[k] = x;
    return out;
  };
  return {
    upFor: tags(p?.upFor),
    notNow: tags(p?.notNow),
    marks: map(p?.marks, (x) => x === "yes" || x === "notNow"),
    read: map(p?.read, (x) => x === true),
  };
}

/* ---------- requests ---------- */
export default async (req) => {
  try {
    for (const k of ["TBR_SHEET_ID", "TBR_SECRET", "GOOGLE_CLIENT_EMAIL", "GOOGLE_PRIVATE_KEY"])
      if (!env(k)) return json(500, { error: "not_configured", missing: k });
    const action = new URL(req.url).searchParams.get("do") || "";
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const write = req.method === "POST";
    if (!write && req.method !== "GET") return json(405, { error: "method" });

    const s = await load(write);
    const u = who(tok, s);
    if (!u) return json(401, { error: "bad_link" });
    const organiser = u.role === "organiser";
    const body = write ? await req.json().catch(() => ({})) : {};

    if (!write) {
      if (action === "state") return json(200, { role: u.role, me: u.me, club: s.club, books: s.books, prefs: s.prefs });
      if (action === "links") {
        if (!organiser) return json(403, { error: "organiser_only" });
        return json(200, { club: s.tokens.club, members: s.tokens.members });
      }
      return json(404, { error: "unknown" });
    }

    if (action === "prefs") {
      const member = u.role === "member" ? u.me : organiser ? String(body?.member ?? "") : "";
      if (!member || !s.club.members.includes(member)) return json(403, { error: "not_yours" });
      const p = cleanPrefs(body?.prefs, s);
      const updatedAt = new Date().toISOString();
      const values = [[member, JSON.stringify(p.upFor), JSON.stringify(p.notNow), JSON.stringify(p.marks), JSON.stringify(p.read), updatedAt]];
      const row = await rowOf("_responses", member);
      if (row) await put(`_responses!A${row}:F${row}`, values);
      else await append("_responses!A:F", values);
      cache.at = 0;
      return json(200, { ok: true, updatedAt });
    }
    if (!organiser) return json(403, { error: "organiser_only" });

    if (action === "book") {
      const row = s.bookRow[String(body?.id ?? "")];
      const status = body?.status;
      if (!row || (status !== "active" && status !== "picked")) return json(400, { error: "bad_book" });
      const at = status === "picked" ? String(body?.pickedAt || new Date().toISOString()) : "";
      await put(`_pool!I${row}:J${row}`, [[status, at]]);
      cache.at = 0;
      return json(200, { ok: true });
    }
    if (action === "config") {
      const n = Math.round(Number(body?.poolCap));
      if (!(n >= 1 && n <= 100)) return json(400, { error: "bad_cap" });
      await setConfig(s, "poolCap", n);
      cache.at = 0;
      return json(200, { ok: true });
    }
    if (action === "revoke") {
      const member = String(body?.member ?? "");
      const id = s.tabId[member];
      if (id === undefined) return json(400, { error: "no_member" });
      const rev = (Number(s.cfg["rev." + id]?.value) || 0) + 1;
      await setConfig(s, "rev." + id, rev);
      cache.at = 0;
      return json(200, { ok: true, token: sign("m:" + id, rev) });
    }
    return json(404, { error: "unknown" });
  } catch (e) {
    console.error(e);
    return json(502, { error: "sheet_unreachable" });
  }
};

export const config = { path: "/swipe-tbr/api" };
