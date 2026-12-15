export type Mood = "tense" | "fun" | "heavy" | "gentle";
export type Mark = "yes" | "notNow";
/** Where a mood or genre stands for one member. v4 sets it directly instead of cycling a chip. */
export type Stance = "upFor" | "notNow";

/** The club's settings, from the `_config` tab. */
export interface Club {
  name: string;
  members: string[];
  poolCap: number;
  lastSync: string;
  syncReport: { added: number; merged: number; uncertainMoods: number } | null;
}

/** One book: a row of the `_pool` tab. */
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

/** One member's row of the `_responses` tab: everything they have said. Nothing in it expires. */
export interface Prefs {
  upFor: string[];
  notNow: string[];
  marks: Record<string, Mark>;
  read: Record<string, true>;
  updatedAt: string;
}
