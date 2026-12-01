// Tracks the effective theme and lets the page override it.
// The theme is data-theme="dark" | "light" on <html> (set by the artifact viewer or by the
// toggle here); with no attribute the system preference applies. app.css styles all three cases.
const KEY = "mermaid-picker-theme";
const root = document.documentElement;
const mq = matchMedia("(prefers-color-scheme: dark)");

try {
  const saved = localStorage.getItem(KEY);
  if (saved === "dark" || saved === "light") root.dataset.theme = saved;
} catch {
  /* storage unavailable */
}

function isDark(): boolean {
  const t = root.dataset.theme;
  if (t === "dark") return true;
  if (t === "light") return false;
  return mq.matches;
}

export const theme = $state({ dark: isDark() });

const sync = () => (theme.dark = isDark());
new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
mq.addEventListener("change", sync);

export function toggleTheme() {
  const next = theme.dark ? "light" : "dark";
  root.dataset.theme = next;
  theme.dark = next === "dark";
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* not persisted */
  }
}
