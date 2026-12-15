// An invented club for looking around. It lives in memory only and is never written to the database.
import { GENRES } from "./logic";
import type { Book, Club, Mark, Mood, Prefs } from "./types";

export const SAMPLE_ME = "sample-me";

export function nameKey(name: string): string {
  const bytes = new TextEncoder().encode(name);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return "n:" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function keyName(key: string): string | null {
  if (!key.startsWith("n:")) return null;
  try {
    const bin = atob(key.slice(2).replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

const MEMBERS = ["Ana", "Ben", "Carla", "Dev", "Eli", "Fay", "Gus", "Hana"];
const M: Record<string, Mood> = { t: "tense", f: "fun", h: "heavy", g: "gentle" };

type Row = [string, string, number, string, string, string?];
// title, author, genre index, mood, listers, note
const ROWS: Row[] = [
  ["Piranesi", "Susanna Clarke", 4, "g", "Carla,Fay", "Short and strange. You can finish it in a weekend."],
  ["A Gentleman in Moscow", "Amor Towles", 1, "g", "Dev"],
  ["The Remains of the Day", "Kazuo Ishiguro", 0, "h", "Eli", "Quiet, and it stays with you."],
  ["Station Eleven", "Emily St. John Mandel", 3, "h", "Gus"],
  ["The House in the Cerulean Sea", "TJ Klune", 4, "g", "Ana,Hana", "For when we need something kind."],
  ["Braiding Sweetgrass", "Robin Wall Kimmerer", 11, "g", "Fay"],
  ["The Thursday Murder Club", "Richard Osman", 2, "f", "Ben"],
  ["Olive Kitteridge", "Elizabeth Strout", 8, "h", "Carla", "Linked stories, easy to read in pieces."],
  ["We Have Always Lived in the Castle", "Shirley Jackson", 6, "t", "Gus"],
  ["Project Hail Mary", "Andy Weir", 3, "f", "Ben,Dev"],
  ["The Night Circus", "Erin Morgenstern", 4, "g", "Hana"],
  ["Circe", "Madeline Miller", 4, "f", "Hana"],
  ["The Name of the Wind", "Patrick Rothfuss", 4, "f", "Dev"],
  ["Dune", "Frank Herbert", 3, "t", "Gus"],
  ["The Left Hand of Darkness", "Ursula K. Le Guin", 3, "h", "Eli"],
  ["Klara and the Sun", "Kazuo Ishiguro", 3, "h", "Ana"],
  ["The Hitchhiker's Guide to the Galaxy", "Douglas Adams", 3, "f", "Ben"],
  ["Wolf Hall", "Hilary Mantel", 1, "h", "Dev"],
  ["The Song of Achilles", "Madeline Miller", 1, "t", "Hana"],
  ["Pachinko", "Min Jin Lee", 1, "h", "Fay"],
  ["All the Light We Cannot See", "Anthony Doerr", 1, "h", "Carla"],
  ["Hamnet", "Maggie O'Farrell", 1, "h", "Eli"],
  ["The Secret History", "Donna Tartt", 0, "t", "Gus,Hana"],
  ["Normal People", "Sally Rooney", 0, "h", "Carla"],
  ["A Little Life", "Hanya Yanagihara", 0, "h", "Eli"],
  ["The Goldfinch", "Donna Tartt", 0, "t", "Fay"],
  ["Lincoln in the Bardo", "George Saunders", 0, "h", "Dev"],
  ["Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", 0, "f", "Ana,Ben"],
  ["The Overstory", "Richard Powers", 0, "h", "Gus"],
  ["The Seven Husbands of Evelyn Hugo", "Taylor Jenkins Reid", 5, "f", "Hana"],
  ["Red, White & Royal Blue", "Casey McQuiston", 5, "f", "Hana"],
  ["Beach Read", "Emily Henry", 5, "g", "Fay"],
  ["Pride and Prejudice", "Jane Austen", 7, "g", "Fay"],
  ["Jane Eyre", "Charlotte Brontë", 7, "t", "Carla"],
  ["Middlemarch", "George Eliot", 7, "g", "Eli"],
  ["The Count of Monte Cristo", "Alexandre Dumas", 7, "f", "Gus"],
  ["Emma", "Jane Austen", 7, "g", "Ana"],
  ["The Girl with the Dragon Tattoo", "Stieg Larsson", 2, "t", "Gus"],
  ["In the Woods", "Tana French", 2, "t", "Hana"],
  ["The Silent Patient", "Alex Michaelides", 2, "t", "Ben"],
  ["Big Little Lies", "Liane Moriarty", 2, "t", "Carla"],
  ["Educated", "Tara Westover", 9, "h", "Dev"],
  ["Born a Crime", "Trevor Noah", 9, "f", "Ana,Fay"],
  ["Just Kids", "Patti Smith", 9, "g", "Eli"],
  ["The Year of Magical Thinking", "Joan Didion", 9, "h", "Carla"],
  ["Sapiens", "Yuval Noah Harari", 10, "h", "Dev"],
  ["The Splendid and the Vile", "Erik Larson", 10, "t", "Ben"],
  ["Entangled Life", "Merlin Sheldrake", 11, "g", "Fay"],
  ["Mexican Gothic", "Silvia Moreno-Garcia", 6, "t", "Hana"],
  ["The Haunting of Hill House", "Shirley Jackson", 6, "t", "Gus"],
  ["Howl's Moving Castle", "Diana Wynne Jones", 13, "f", "Hana"],
  ["Legends & Lattes", "Travis Baldree", 4, "g", "Ben"],
  ["The Anthropocene Reviewed", "John Green", 12, "g", "Ana"],
];
const PICKS: Row[] = [
  ["Rebecca", "Daphne du Maurier", 7, "t", "Hana"],
  ["The Princess Bride", "William Goldman", 4, "f", "Ben"],
  ["Gilead", "Marilynne Robinson", 0, "g", "Eli"],
  ["Beloved", "Toni Morrison", 0, "h", "Dev"],
  ["The Martian", "Andy Weir", 3, "f", "Ben"],
  ["Gone Girl", "Gillian Flynn", 2, "t", "Gus"],
];
// Each member's chips: up for, not now, and how many days ago they last changed anything.
const CHIPS: Record<string, [string[], string[], number]> = {
  Ana: [["gentle", "Science fiction"], ["Horror"], 0],
  Ben: [["fun", "Fantasy"], ["heavy"], 2],
  Carla: [["gentle", "Literary fiction"], ["Horror"], 1],
  Dev: [["heavy", "Historical fiction"], [], 9],
  Eli: [["gentle"], ["Crime and thriller"], 4],
  Fay: [["gentle", "Fantasy", "Science and nature"], ["tense"], 3],
  Gus: [["tense"], ["Romance"], 44],
  Hana: [["fun", "tense"], [], 16],
};

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSample() {
  const rand = rng(11);
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86400000).toISOString();
  const books: Record<string, Book> = {};
  const add = (r: Row, i: number, prefix: string, pickedAt = "") => {
    const id = prefix + String(i + 1).padStart(2, "0");
    books[id] = {
      id,
      title: r[0],
      author: r[1],
      genre: GENRES[r[2]],
      mood: M[r[3]],
      listers: r[4].split(","),
      note: r[5] ?? "",
      status: pickedAt ? "picked" : "active",
      pickedAt,
      goodreadsUrl: "https://www.goodreads.com/search?q=" + encodeURIComponent(r[0] + " " + r[1]),
    };
  };
  ROWS.forEach((r, i) => add(r, i, "b"));
  PICKS.forEach((r, i) => add(r, i, "p", daysAgo(200 - i * 33)));

  const prefs: Record<string, Prefs> = {};
  const ids = Object.keys(books).filter((id) => id.startsWith("b"));
  for (const m of MEMBERS) {
    const [upFor, notNow, age] = CHIPS[m];
    const marks: Record<string, Mark> = {};
    const read: Record<string, true> = {};
    if (m !== "Ana") {
      for (const id of ids) {
        const b = books[id];
        const r = rand();
        if (!b.listers.includes(m) && r < 0.22) marks[id] = upFor.includes(b.mood) || rand() < 0.45 ? "yes" : "notNow";
        if (rand() < 0.07) read[id] = true;
      }
    }
    prefs[m === "Ana" ? SAMPLE_ME : nameKey(m)] = { upFor, notNow, marks, read, updatedAt: daysAgo(age) };
  }
  // The viewer (Ana) has a few marks and one book already read.
  Object.assign(prefs[SAMPLE_ME].marks, { b02: "yes", b08: "notNow", b12: "yes" });
  prefs[SAMPLE_ME].read.b33 = true;

  const club: Club = {
    name: "Sample club",
    members: MEMBERS,
    poolCap: 30,
    lastSync: daysAgo(6),
    syncReport: { added: 4, merged: 2, uncertainMoods: 6 },
  };
  return { club, books, prefs, claims: { [SAMPLE_ME]: "Ana" } as Record<string, string> };
}

