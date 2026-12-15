// Runs the server function against an in-memory stand-in for the Google Sheets API.
// No network and no real credentials: node test/api.test.mjs
import assert from "node:assert/strict";
import { calls, claude, grid, tabs } from "./fake-sheets.mjs";

const { default: handler, sign } = await import("../netlify/functions/api.mjs");
const call = async (token, action, body) => {
  const res = await handler(
    new Request("https://site.example/swipe-tbr/api?do=" + action, {
      method: body ? "POST" : "GET",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    }),
  );
  return { status: res.status, body: await res.json() };
};
const ana = sign("m:11"), ben = sign("m:22"), club = sign("club"), org = sign("organiser");

// Who each link is
assert.equal((await call("nope", "state")).status, 401);
assert.equal((await call("", "state")).status, 401);
let r = await call(club, "state");
assert.deepEqual([r.status, r.body.role, r.body.me], [200, "club", ""]);
assert.deepEqual(r.body.club.members, ["Ana", "Ben"]);
assert.deepEqual(r.body.books.gr1.listers, ["Ana", "Ben"]);
assert.equal(JSON.stringify(r.body).includes(ana), false, "state must not carry tokens");
r = await call(ana, "state");
assert.deepEqual([r.body.role, r.body.me], ["member", "Ana"]);

// A member saves their own answers; unknown books and bad values are dropped
r = await call(ana, "prefs", { member: "Ben", prefs: { upFor: ["fun", "fun", 7], marks: { gr1: "yes", gr2: "maybe", zz: "yes" }, read: { gr2: true } } });
assert.equal(r.status, 200);
assert.deepEqual(grid._responses[1].slice(0, 5), ["Ana", '["fun"]', "[]", '{"gr1":"yes"}', '{"gr2":true}']);
r = await call(ana, "prefs", { prefs: { marks: { gr1: "notNow" } } });
assert.equal(grid._responses.length, 2, "second save updates the same row");
r = await call(ben, "state");
assert.equal(r.body.prefs.Ana.marks.gr1, "notNow");

// The club link and members cannot do what is not theirs
assert.equal((await call(club, "prefs", { prefs: {} })).status, 403);
assert.equal((await call(ana, "book", { id: "gr1", status: "picked" })).status, 403);
assert.equal((await call(ana, "links")).status, 403);
assert.equal((await call(ana, "revoke", { member: "Ben" })).status, 403);

// The organiser acts for a member, picks a book, changes the cap, lists links
assert.equal((await call(org, "prefs", { member: "Ben", prefs: { notNow: ["tense"] } })).status, 200);
assert.equal(grid._responses[2][0], "Ben");
assert.equal((await call(org, "prefs", { member: "Zed", prefs: {} })).status, 403);
assert.equal((await call(org, "book", { id: "gr2", status: "picked", pickedAt: "2026-12-15T12:00:00.000Z" })).status, 200);
assert.deepEqual(grid._pool[2].slice(8), ["picked", "2026-12-15T12:00:00.000Z"]);
assert.equal((await call(org, "book", { id: "gr2", status: "active" })).status, 200);
assert.deepEqual(grid._pool[2].slice(8), ["active", ""]);
assert.equal((await call(org, "book", { id: "nope", status: "picked" })).status, 400);
assert.equal((await call(org, "config", { poolCap: 15 })).status, 200);
assert.deepEqual(grid._config[2], ["poolCap", 15]);
assert.equal((await call(org, "config", { poolCap: 500 })).status, 400);
r = await call(org, "links");
assert.deepEqual(r.body, { club, members: { Ana: ana, Ben: ben } });

// Replacing one member's link leaves the others working
r = await call(org, "revoke", { member: "Ana" });
assert.equal(r.status, 200);
assert.notEqual(r.body.token, ana);
assert.deepEqual(grid._config.at(-1), ["rev.11", 1]);
assert.equal((await call(ana, "prefs", { prefs: {} })).status, 401);
assert.equal((await call(r.body.token, "state")).body.me, "Ana");
assert.equal((await call(ben, "state")).body.me, "Ben");

// Sync: the club link cannot ask; a member can. Ben's "Dune: Book One" joins Dune, books already in
// the pool keep their row, genre, mood and status, and new books are added below them.
assert.equal((await call(club, "sync", {})).status, 403);
grid._pool[1][5] = "tense"; // a mood corrected by hand
await call(org, "book", { id: "gr2", status: "picked", pickedAt: "2026-12-15T12:00:00.000Z" });
r = await call(ben, "sync", {});
assert.deepEqual([r.status, r.body.added, r.body.merged, r.body.removed, r.body.uncertainMoods], [200, 3, 1, 0, 3]);
assert.deepEqual(grid._pool[1], ["gr1", "Piranesi", "Susanna Clarke", "https://www.goodreads.com/book/show/1", "Fantasy", "tense", "Short and strange.", '["Ana"]', "active", ""]);
assert.deepEqual(grid._pool[2].slice(6), ["The first one.", '["Ana","Ben"]', "picked", "2026-12-15T12:00:00.000Z"]);
assert.deepEqual(grid._pool[3], ["gr5", "Klara and the Sun", "Kazuo Ishiguro", "https://www.goodreads.com/book/show/5-klara", "Science fiction", "fun", "", '["Ana"]', "active", ""]);
assert.deepEqual(grid._pool[4].slice(0, 6), ["t-the-hitchhiker-s-guide-to-the-galaxy-douglas-adams", "the hitchhiker's guide to the galaxy", "douglas adams", "", "Other", "heavy"]);
assert.equal(grid._pool[5][0], "t-olive-kitteridge-elizabeth-strout");
assert.equal(grid._pool.length, 6);
assert.equal((await call(ben, "state")).body.club.syncReport.added, 3);
assert.equal((await call(ben, "sync", {})).status, 429, "one sync a minute");
await call(org, "book", { id: "gr2", status: "active" });

// A book nobody lists any more leaves the pool but keeps its row; listing it again brings it back
grid._config.find((x) => x[0] === "lastSync")[1] = "2026-01-01T00:00:00.000Z";
grid.Ana.splice(1, 1);
r = await call(org, "sync", {});
assert.deepEqual([r.body.added, r.body.removed], [0, 1]);
assert.deepEqual(grid._pool[1].slice(7, 9), ["[]", "removed"]);
grid._config.find((x) => x[0] === "lastSync")[1] = "2026-01-01T00:00:00.000Z";
grid.Ben.push(["piranesi", "Susanna Clarke", "", "", ""]);
r = await call(org, "sync", {});
assert.deepEqual([r.body.added, grid._pool[1][7], grid._pool[1][8], grid._pool.length], [0, '["Ben"]', "active", 6]);

// With an API key, Claude sets genre and mood of new books; a genre the member typed stands
process.env.ANTHROPIC_API_KEY = "test-key";
grid._config.find((x) => x[0] === "lastSync")[1] = "2026-01-01T00:00:00.000Z";
grid.Ana.push(["Hamnet", "Maggie O'Farrell", "https://www.goodreads.com/book/show/7", "", ""], ["The Road", "Cormac McCarthy", "", "sci-fi", ""]);
claude.books = [
  { index: 0, genre: "Historical fiction", mood: "heavy", mood_confident: true },
  { index: 1, genre: "Literary fiction", mood: "tense", mood_confident: false },
];
r = await call(org, "sync", {});
assert.deepEqual([r.body.added, r.body.uncertainMoods], [2, 1]);
assert.deepEqual(grid._pool[6].slice(0, 6), ["gr7", "Hamnet", "Maggie O'Farrell", "https://www.goodreads.com/book/show/7", "Historical fiction", "heavy"]);
assert.deepEqual(grid._pool[7].slice(4, 6), ["Science fiction", "tense"]);
assert.equal(claude.requests.length, 1);
assert.equal(claude.requests[0].output_config.format.type, "json_schema");
assert.deepEqual(JSON.parse(claude.requests[0].messages[0].content)[1], { index: 1, title: "The Road", author: "Cormac McCarthy", member_genre: "sci-fi" });
delete process.env.ANTHROPIC_API_KEY;

// A renamed tab keeps its link; a new tab gets one at once
tabs[1].title = "Benedict";
tabs.push({ sheetId: 33, title: "Carla" });
await call(org, "config", { poolCap: 30 }); // any write clears the short cache
assert.equal((await call(ben, "state")).body.me, "Benedict");
assert.equal((await call(sign("m:33"), "state")).body.me, "Carla");

console.log(`ok: all checks passed (${calls.length} sheet calls)`);
