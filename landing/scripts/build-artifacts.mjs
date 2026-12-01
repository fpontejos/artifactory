// Builds every artifact listed in src/artifacts.json and copies its single-file
// page to dist/<slug>/index.html, so the landing page can link to /<slug>/.
// Each artifact lives in ../<slug> and writes dist/index.html on `npm run build`.
import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const landing = fileURLToPath(new URL("..", import.meta.url));
const artifacts = JSON.parse(readFileSync(join(landing, "src/artifacts.json"), "utf8"));

for (const { slug } of artifacts) {
  const dir = join(landing, "..", slug);
  const run = (cmd) => execSync(cmd, { cwd: dir, stdio: "inherit" });
  if (!existsSync(join(dir, "node_modules"))) run("npm ci");
  run("npm run build");
  const out = join(landing, "dist", slug);
  mkdirSync(out, { recursive: true });
  copyFileSync(join(dir, "dist/index.html"), join(out, "index.html"));
  console.log(`${slug}: copied to dist/${slug}/index.html`);
}
