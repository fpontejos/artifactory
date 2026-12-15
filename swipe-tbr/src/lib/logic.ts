// The two rules of spec v3 (section 7): support and ranking. Unchanged since v4.
// v4.2 adds suggest(), which is display only and does not affect the ranking.
import type { Book, Mark, Mood, Prefs } from "./types";

/** v4.2 kit: hue and tint for cards and dots; edge and deep for the Pool rank badge. */
export const MOODS: Record<Mood, { name: string; feel: string; label: string; hue: string; tint: string; edge: string; deep: string }> = {
  tense: { name: "Tense", feel: "Gripping", label: "Tense, gripping", hue: "#ca3500", tint: "#ffedd4", edge: "#ff8904", deep: "#7e2a0c" },
  fun: { name: "Fun", feel: "Adventurous", label: "Fun, adventurous", hue: "#a800b7", tint: "#fae8ff", edge: "#ed6aff", deep: "#721378" },
  heavy: { name: "Heavy", feel: "Contemplative", label: "Heavy, contemplative", hue: "#0069a8", tint: "#dff2fe", edge: "#00bcff", deep: "#024a70" },
  gentle: { name: "Gentle", feel: "Comforting", label: "Gentle, comforting", hue: "#007a55", tint: "#d0fae5", edge: "#00d492", deep: "#004f3b" },
};
export const MOOD_KEYS = Object.keys(MOODS) as Mood[];

export const GENRES = [
  "Literary fiction",
  "Historical fiction",
  "Crime and thriller",
  "Science fiction",
  "Fantasy",
  "Romance",
  "Horror",
  "Classics",
  "Short stories",
  "Memoir and biography",
  "History",
  "Science and nature",
  "Essays and ideas",
  "Young adult",
  "Other",
];

export const tagLabel = (tag: string) => (tag in MOODS ? MOODS[tag as Mood].label.toLowerCase() : tag);

export interface Support {
  /** true: would read it now. false: not now. null: no opinion. */
  value: boolean | null;
  via: "mark" | "notNow" | "upFor" | "list" | "none";
  text: string;
}

/** Spec 7.1: the first line that applies decides. */
export function support(book: Book, name: string | null, prefs: Prefs | null | undefined): Support {
  const mark = prefs?.marks[book.id];
  if (mark === "yes") return { value: true, via: "mark", text: "You marked it yes." };
  if (mark === "notNow") return { value: false, via: "mark", text: "You marked it not now." };
  const tags = [book.mood, book.genre];
  const no = tags.find((t) => prefs?.notNow.includes(t));
  if (no) return { value: false, via: "notNow", text: `Counts as not now: your “${tagLabel(no)}” preference.` };
  const yes = tags.find((t) => prefs?.upFor.includes(t));
  if (yes) return { value: true, via: "upFor", text: `Counts as yes: you are up for “${tagLabel(yes)}”.` };
  if (name && book.listers.includes(name)) return { value: true, via: "list", text: "Counts as yes: it is on your list." };
  return { value: null, via: "none", text: "No opinion from you yet." };
}

/** v4.2 Queue: the answer the app expects from this member, with the reason shown above the buttons. */
export interface Suggestion {
  mark: Mark;
  why: string;
}

/** Stated preferences decide first, in the same order as support(); then earlier answers on the same mood. */
export function suggest(book: Book, prefs: Prefs | null | undefined, books: Book[]): Suggestion | null {
  if (!prefs) return null;
  const mood = MOODS[book.mood].name;
  if (prefs.notNow.includes(book.mood)) return { mark: "notNow", why: `${mood} is set to not now in your vibes.` };
  if (prefs.notNow.includes(book.genre)) return { mark: "notNow", why: `${book.genre} is set to not now in your genres.` };
  if (prefs.upFor.includes(book.mood)) return { mark: "yes", why: `You are up for ${mood.toLowerCase()} books.` };
  if (prefs.upFor.includes(book.genre)) return { mark: "yes", why: `You are up for ${book.genre.toLowerCase()}.` };
  let yes = 0;
  let no = 0;
  for (const b of books) {
    if (b.id === book.id || b.mood !== book.mood) continue;
    if (prefs.marks[b.id] === "yes") yes++;
    else if (prefs.marks[b.id] === "notNow") no++;
  }
  if (yes === no) return null;
  const n = Math.max(yes, no);
  const said = yes > no ? "yes" : "not now";
  return {
    mark: yes > no ? "yes" : "notNow",
    why: `You said ${said} to ${n} other ${mood.toLowerCase()} ${n === 1 ? "book" : "books"}.`,
  };
}

export interface Row {
  book: Book;
  supporters: number;
  readers: number;
}

/** Spec 7.2: supporters, then listers, then title. No weights. */
export function rankPool(books: Book[], members: string[], prefs: Record<string, Prefs>): Row[] {
  return books
    .map((book) => ({
      book,
      supporters: members.filter((m) => support(book, m, prefs[m]).value === true).length,
      readers: members.filter((m) => prefs[m]?.read[book.id]).length,
    }))
    .sort(
      (a, b) =>
        b.supporters - a.supporters ||
        b.book.listers.length - a.book.listers.length ||
        a.book.title.localeCompare(b.book.title),
    );
}

export function ago(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (!iso || isNaN(t)) return "";
  const days = Math.floor((now - t) / 86400000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 70) return `${Math.floor(days / 7)} weeks ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export const day = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};
export const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** Who put the book in the pool, for the line under its note. */
export const listerLine = (book: Book) =>
  book.listers.length ? `${book.listers.join(" and ")}, who listed it` : "Note from the lister";
