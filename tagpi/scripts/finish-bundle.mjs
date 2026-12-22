// Copies dist/index.html to bundle.html and checks it will load as an artifact:
// one self-contained document, scripts and styles only from allowed hosts.
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { basename } from "node:path";

const SCRIPT_HOSTS = [
  "https://cdnjs.cloudflare.com/", "https://cdn.jsdelivr.net/npm/", "https://unpkg.com/",
  "https://cdn.tailwindcss.com/", "https://code.jquery.com/", "https://cdn.plot.ly/",
];
const STYLE_HOSTS = ["https://fonts.googleapis.com/"];

const html = readFileSync("dist/index.html", "utf8");
// Blank inline script/style bodies: inlined code can contain tag-like strings.
const shell = html
  .replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, "$1$2")
  .replace(/(<style\b[^>]*>)[\s\S]*?(<\/style>)/gi, "$1$2");

const errors = [];
const warnings = [];
for (const [tag, name] of shell.matchAll(/<(script|link|img|source|video|audio)\b[^>]*>/gi)) {
  const url = (tag.match(/\s(?:src|href)=["']([^"']+)["']/i) || [])[1];
  if (!url || /^(data:|blob:|#)/i.test(url)) continue;
  const kind = name.toLowerCase();
  const isStyle = kind === "link" && /rel=["']?stylesheet/i.test(tag);
  const isPreconnect = kind === "link" && /rel=["']?(preconnect|dns-prefetch)/i.test(tag);
  if (isPreconnect) continue;
  if (kind === "script") {
    if (!SCRIPT_HOSTS.some((h) => url.startsWith(h))) errors.push(`script not loadable: ${tag}`);
  } else if (isStyle) {
    if (!STYLE_HOSTS.some((h) => url.startsWith(h))) errors.push(`stylesheet not loadable: ${tag}`);
  } else if (kind === "link" && /rel=["']?modulepreload/i.test(tag)) {
    errors.push(`local module not inlined: ${tag}`);
  } else {
    warnings.push(`will not load (inline it as a data: URI or remove it): ${tag}`);
  }
}

const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim();
if (!title) warnings.push("index.html has no <title>; add a two-to-four-word name.");
else if (title === basename(process.cwd())) warnings.push(`<title> is still the folder name "${title}"; replace it with a real name.`);

for (const w of warnings) console.warn("warning: " + w);
if (errors.length) {
  for (const e of errors) console.error("error: " + e);
  process.exit(1);
}
writeFileSync("bundle.html", html);
const kb = (statSync("bundle.html").size / 1024).toFixed(0);
console.log(`bundle.html written (${kb} kB)`);
