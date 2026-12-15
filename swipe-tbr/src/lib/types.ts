export type Mood = "tense" | "fun" | "heavy" | "gentle";
export type Mark = "yes" | "notNow";
/** Where a mood or genre stands for one member. v4 sets it directly instead of cycling a chip. */
export type Stance = "upFor" | "notNow";

/** config/club */
export interface Club {
  name: string;
  members: string[];
  poolCap: number;
  lastSync: string;
  syncReport: { added: number; merged: number; uncertainMoods: number } | null;
}

/** books/{bookId} */
export interface Book {
  id: string;
  title: string;
  author: string;
  goodreadsUrl: string;
  genre: string;
  mood: Mood;
  note: string;
  listers: string[];
  status: "active" | "picked" | "removed";
  pickedAt: string;
}

/** prefs/{key}: everything one member has said. Nothing in it expires. */
export interface Prefs {
  upFor: string[];
  notNow: string[];
  marks: Record<string, Mark>;
  read: Record<string, true>;
  updatedAt: string;
}
