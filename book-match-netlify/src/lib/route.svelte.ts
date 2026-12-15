const VIEWS = ["pool", "queue", "mine", "organiser"] as const;
export type View = (typeof VIEWS)[number];

/* v3 links still land somewhere sensible. */
const OLD: Record<string, View> = { next: "mine", "my-books": "mine" };

/** A link token is 22 URL-safe characters; it stays in the address so the page can be bookmarked. */
const TOKEN = /^[A-Za-z0-9_-]{22}$/;
const parts = () => location.hash.slice(1).split("/");
export const linkToken = TOKEN.test(parts()[0]) ? parts()[0] : "";

function read(): View {
  const p = parts();
  const name = (TOKEN.test(p[0]) ? p[1] : p[0]) ?? "";
  if (name in OLD) return OLD[name];
  return (VIEWS as readonly string[]).includes(name) ? (name as View) : "mine";
}

export const ui = $state({
  view: read(),
  /** Book whose detail sheet is open. */
  sheet: null as string | null,
});

window.addEventListener("hashchange", () => (ui.view = read()));

export function go(view: View) {
  ui.view = view;
  ui.sheet = null;
  try {
    location.hash = linkToken ? linkToken + "/" + view : view;
  } catch {
    /* the view still changes in memory */
  }
  window.scrollTo(0, 0);
}
