// Shared state and the data layer. Live data comes from the club's Google Sheet through the
// site's own server function (netlify/functions/api.mjs); the link in the address bar says who
// is looking. The sample club lives in memory only.
import * as L from "./logic";
import { linkToken } from "./route.svelte";
import { SAMPLE_ME, buildSample, keyName, nameKey } from "./sample";
import type { Book, Club, Mark, Mood, Prefs, Stance } from "./types";

/** A toast may carry one action, such as Undo after a Queue answer. */
export interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const TOAST_MS = 30_000;
const TOAST_ACTION_MS = 10_000;

type Docs<T> = Record<string, T>;
interface Data {
  club: Club | null;
  books: Docs<Book>;
  claims: Docs<string>;
  prefs: Docs<Prefs>;
}
const blank = (): Data => ({ club: null, books: {}, claims: {}, prefs: {} });
const noPrefs = (): Prefs => ({ upFor: [], notNow: [], marks: {}, read: {}, updatedAt: "" });

/* ---------- reading untrusted documents ---------- */
type Raw = Record<string, unknown>;
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const strs = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});

function asBook(id: string, d: Raw): Book {
  const status = str(d.status, "active");
  const url = str(d.goodreadsUrl);
  const mood = str(d.mood);
  return {
    id,
    title: str(d.title, "Untitled"),
    author: str(d.author),
    goodreadsUrl: url.startsWith("https://") ? url : "",
    genre: str(d.genre, "Other"),
    mood: (mood in L.MOODS ? mood : "gentle") as Mood,
    note: str(d.note).slice(0, 140),
    listers: strs(d.listers),
    status: status === "picked" || status === "removed" ? status : "active",
    pickedAt: str(d.pickedAt),
  };
}
function asClub(d: Raw): Club {
  const r = d.syncReport ? obj(d.syncReport) : null;
  return {
    name: str(d.name, "Book club"),
    members: strs(d.members),
    poolCap: typeof d.poolCap === "number" ? d.poolCap : 30,
    lastSync: str(d.lastSync),
    syncReport: r && {
      added: Number(r.added) || 0,
      merged: Number(r.merged) || 0,
      uncertainMoods: Number(r.uncertainMoods) || 0,
    },
  };
}
function asPrefs(d: Raw): Prefs {
  const marks: Docs<Mark> = {};
  for (const [k, v] of Object.entries(obj(d.marks))) if (v === "yes" || v === "notNow") marks[k] = v;
  const read: Docs<true> = {};
  for (const [k, v] of Object.entries(obj(d.read))) if (v === true) read[k] = true;
  return { upFor: strs(d.upFor), notNow: strs(d.notNow), marks, read, updatedAt: str(d.updatedAt) };
}

/* ---------- the club's server ---------- */
let token = "";
const live: Data = blank();
let liveId: string | null = null;
let liveOwner = false;
const chains = new Map<string, Promise<void>>();
const synced = new Set<string>();
/** Saves still on their way. While any are, a poll must not put older answers back. */
let busy = 0;

class ApiError extends Error {
  constructor(public status: number) {
    super("api " + status);
  }
}
async function api(action: string, body?: object): Promise<Raw> {
  const res = await fetch("/swipe-tbr/api?do=" + action, {
    method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + token, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new ApiError(res.status);
  return obj(await res.json());
}

class Store {
  status = $state<"loading" | "ready" | "nodb">("loading");
  /** Why there is no live data: no link in the address, a link that is not valid, or no connection. */
  problem = $state<"" | "nolink" | "badlink" | "offline">("");
  /** Member links, for the organiser to hand out. */
  links = $state.raw<{ club: string; members: Docs<string> } | null>(null);
  sample = $state(false);
  slow = $state(false);
  readOnly = $state(false);
  toast = $state<Toast | null>(null);
  myId = $state<string | null>(null);
  isOwner = $state(false);
  /** Single-device mode: the organiser's device acts for this member. */
  actAs = $state<string | null>(null);

  club = $state.raw<Club | null>(null);
  books = $state.raw<Docs<Book>>({});
  claims = $state.raw<Docs<string>>({});
  prefs = $state.raw<Docs<Prefs>>({});

  members = $derived(this.club?.members ?? []);
  meName = $derived(this.actAs ?? (this.myId ? (this.claims[this.myId] ?? null) : null));
  meKey = $derived(this.actAs ? nameKey(this.actAs) : this.myId);
  canAct = $derived(!!this.meKey && !!this.meName && !this.readOnly && (this.sample || this.status === "ready"));

  /** Each member's preferences by name. If two documents exist for one member, the newer one counts. */
  by = $derived.by(() => {
    const out: Docs<Prefs> = {};
    for (const key of Object.keys(this.prefs)) {
      const name = keyName(key) ?? this.claims[key];
      if (!name || !this.members.includes(name)) continue;
      const p = this.prefs[key];
      if (!out[name] || p.updatedAt > out[name].updatedAt) out[name] = p;
    }
    return out;
  });
  myPrefs = $derived(this.meName ? (this.by[this.meName] ?? null) : null);
  pool = $derived(Object.values(this.books).filter((b) => b.status === "active"));
  ranking = $derived(L.rankPool(this.pool, this.members, this.by));
  picked = $derived(
    Object.values(this.books)
      .filter((b) => b.status === "picked")
      .sort((a, b) => b.pickedAt.localeCompare(a.pickedAt)),
  );
  /** Active books this member has not marked and did not list, in ranking order (spec 8, Queue). */
  queue = $derived(
    this.ranking.filter((r) => !this.myPrefs?.marks[r.book.id] && !r.book.listers.includes(this.meName ?? "")),
  );

  mySupport(book: Book): L.Support {
    return L.support(book, this.meName, this.myPrefs);
  }
  claimedBy(name: string): string | null {
    return Object.keys(this.claims).find((id) => this.claims[id] === name) ?? null;
  }

  /* ---------- writes ---------- */
  /** Shows a toast that closes after `ms`: 30 seconds by default, 10 when it carries an action such as Undo. */
  say(text: string, action?: Toast["action"], ms = action ? TOAST_ACTION_MS : TOAST_MS) {
    const t: Toast = { text, action };
    this.toast = t;
    setTimeout(() => {
      if (this.toast === t) this.toast = null;
    }, ms);
  }
  private local<K extends keyof Data>(kind: K, value: Data[K]) {
    (this as unknown as Data)[kind] = value;
    if (!this.sample) live[kind] = value;
  }
  private put(path: string, body: object | null) {
    if (this.sample || !token || !body) return;
    const [kind, id] = path.split("/");
    const b = JSON.parse(JSON.stringify(body)) as Raw;
    const send = (): Promise<unknown> =>
      kind === "prefs"
        ? api("prefs", { member: keyName(id), prefs: b })
        : kind === "books"
          ? api("book", { id, status: b.status, pickedAt: b.pickedAt })
          : api("config", { poolCap: b.poolCap });
    busy++;
    const prev = chains.get(path) ?? Promise.resolve();
    const next = prev
      .then(send)
      .then(() => undefined)
      .catch((e: unknown) => {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          this.say("That was not saved. This link does not allow it; ask the organiser for your own link.");
        } else this.say("That was not saved. Check your connection and try again.");
      })
      .finally(() => {
        busy--;
      });
    chains.set(path, next);
  }
  private mine(change: (p: Prefs) => void): boolean {
    const key = this.meKey;
    if (!key || !this.canAct) return false;
    if (!this.sample && !synced.has("prefs")) {
      this.say("Still loading the club's data. Try again in a moment.");
      return false;
    }
    const had = this.prefs[key] ?? this.myPrefs ?? noPrefs();
    const next: Prefs = {
      upFor: [...had.upFor],
      notNow: [...had.notNow],
      marks: { ...had.marks },
      read: { ...had.read },
      updatedAt: new Date().toISOString(),
    };
    change(next);
    this.local("prefs", { ...this.prefs, [key]: next });
    this.put("prefs/" + key, next);
    return true;
  }

  /** v4: a mood or genre is set to a stance directly; null clears it (replaces the v3 chip cycle). */
  stance(tag: string): Stance | null {
    const p = this.myPrefs;
    return p?.upFor.includes(tag) ? "upFor" : p?.notNow.includes(tag) ? "notNow" : null;
  }
  setStance(tag: string, stance: Stance | null) {
    this.mine((p) => {
      p.upFor = p.upFor.filter((t) => t !== tag);
      p.notNow = p.notNow.filter((t) => t !== tag);
      if (stance) p[stance].push(tag);
    });
  }
  mark(bookId: string, m: Mark | null): boolean {
    return this.mine((p) => {
      if (m) p.marks[bookId] = m;
      else delete p.marks[bookId];
    });
  }
  setRead(bookId: string, on: boolean) {
    this.mine((p) => {
      if (on) p.read[bookId] = true;
      else delete p.read[bookId];
    });
  }

  /* ---------- links ---------- */
  linkFor(t: string): string {
    return location.origin + location.pathname + "#" + t;
  }
  async loadLinks() {
    if (!this.isOwner || this.sample || !token) return;
    try {
      const r = await api("links");
      const members: Docs<string> = {};
      for (const [name, t] of Object.entries(obj(r.members))) members[name] = str(t);
      this.links = { club: str(r.club), members };
    } catch {
      this.say("The links could not be loaded. Check your connection.");
    }
  }
  /** Gives a member a new link; the old one stops working at once. */
  async replaceLink(name: string) {
    try {
      const r = await api("revoke", { member: name });
      if (this.links) this.links = { ...this.links, members: { ...this.links.members, [name]: str(r.token) } };
      this.say(`${name} has a new link. The old one no longer works.`);
    } catch {
      this.say("The link was not replaced. Check your connection.");
    }
  }
  async copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      this.say(`${what} copied.`);
    } catch {
      this.say(text);
    }
  }

  /* ---------- sync ---------- */
  syncing = $state(false);
  /** Asks the server to fold the member tabs of the sheet into the pool. Any member may ask. */
  async requestSync() {
    if (this.syncing) return;
    if (this.sample) return this.say("The sample club has no sheet to sync.");
    if (!token || this.readOnly) return;
    this.syncing = true;
    try {
      const r = await api("sync", {});
      const n = (k: string) => Number(r[k]) || 0;
      const parts = [L.plural(n("added"), "book") + " added"];
      if (n("removed")) parts.push(`${n("removed")} removed`);
      this.say(n("added") || n("removed") ? `Synced: ${parts.join(", ")}.` : "Synced. The pool was already up to date.");
      await this.refresh();
    } catch (e) {
      const status = e instanceof ApiError ? e.status : 0;
      this.say(
        status === 429
          ? "The sheet was synced less than a minute ago. Try again shortly."
          : status === 401 || status === 403
            ? "This link cannot request a sync."
            : "The sync did not finish. Check your connection and try again.",
      );
    } finally {
      this.syncing = false;
    }
  }

  /* ---------- organiser ---------- */
  private putBook(book: Book) {
    this.local("books", { ...this.books, [book.id]: book });
    const { id: _id, ...body } = book;
    this.put("books/" + book.id, body);
  }
  /** Spec 7.3: the organiser picks; the app proposes nothing. */
  pick(bookId: string) {
    const b = this.books[bookId];
    if (this.isOwner && b) this.putBook({ ...b, status: "picked", pickedAt: new Date().toISOString() });
  }
  unpick(bookId: string) {
    const b = this.books[bookId];
    if (this.isOwner && b) this.putBook({ ...b, status: "active", pickedAt: "" });
  }
  setPoolCap(n: number) {
    if (!this.isOwner || !this.club) return;
    const club = { ...this.club, poolCap: Math.max(1, Math.min(100, n)) };
    this.local("club", club);
    this.put("config/club", club);
  }

  /* ---------- sample club ---------- */
  enterSample() {
    const s = buildSample();
    this.sample = true;
    this.actAs = null;
    this.myId = SAMPLE_ME;
    this.isOwner = true;
    Object.assign(this, s);
    remember("1");
  }
  exitSample() {
    this.sample = false;
    this.actAs = null;
    this.myId = liveId;
    this.isOwner = liveOwner;
    Object.assign(this, live);
    remember("");
  }

  /* ---------- start ---------- */
  private take(r: Raw) {
    const role = str(r.role);
    const me = str(r.me);
    const books: Docs<Book> = {};
    for (const [id, d] of Object.entries(obj(r.books))) books[id] = asBook(id, obj(d));
    const prefs: Docs<Prefs> = {};
    for (const [name, d] of Object.entries(obj(r.prefs))) prefs[nameKey(name)] = asPrefs(obj(d));
    live.club = r.club ? asClub(obj(r.club)) : null;
    live.books = books;
    live.claims = me ? { [nameKey(me)]: me } : {};
    if (busy === 0) live.prefs = prefs;
    liveId = me ? nameKey(me) : null;
    liveOwner = role === "organiser";
    this.readOnly = role === "club";
    synced.add("prefs");
    if (!this.sample) {
      this.myId = liveId;
      this.isOwner = liveOwner;
      Object.assign(this, live);
    }
  }
  /** Reads the club's data. Called at start, every 20 seconds while the page is in view, and on return to it. */
  async refresh() {
    if (!token || this.problem === "badlink") return;
    try {
      this.take(await api("state"));
      this.problem = "";
      this.status = "ready";
      rememberLink(token);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        this.problem = "badlink";
        this.status = "nodb";
      } else if (this.status !== "ready") {
        this.problem = "offline";
        this.status = "nodb";
      }
    }
  }
  async start() {
    if (recall() === "1") this.enterSample();
    token = linkToken || recallLink();
    if (!token) {
      this.problem = "nolink";
      this.status = "nodb";
      return;
    }
    const timer = setTimeout(() => (this.slow = true), 10000);
    await this.refresh();
    clearTimeout(timer);
    this.slow = false;
    const visible = () => document.visibilityState === "visible";
    setInterval(() => visible() && void this.refresh(), 20000);
    document.addEventListener("visibilitychange", () => visible() && void this.refresh());
  }
}

function rememberLink(v: string) {
  try {
    localStorage.setItem("swipe-tbr-link", v);
  } catch {
    // storage is a convenience only
  }
}
function recallLink(): string {
  try {
    return localStorage.getItem("swipe-tbr-link") ?? "";
  } catch {
    return "";
  }
}
function remember(v: string) {
  try {
    if (v) localStorage.setItem("swipe-tbr-v4-sample", v);
    else localStorage.removeItem("swipe-tbr-v4-sample");
  } catch {
    // storage is a convenience only
  }
}
function recall(): string {
  try {
    return localStorage.getItem("swipe-tbr-v4-sample") ?? "";
  } catch {
    return "";
  }
}

export const S = new Store();
