// Builds every artifact listed in src/artifacts.json and copies its build output (a single-file
// page, plus any files from its public/ folder) to dist/<slug>/, so the landing page can link to /<slug>/.
// Each artifact lives in ../<slug> and writes dist/index.html on `npm run build`.
// An artifact's server functions (../<slug>/netlify/functions/*) are copied to
// netlify/functions/<slug>-<file>, the site's functions directory. Each function sets its
// own address with `config.path`, under /<slug>/. Netlify bundles the copies from this folder, so
// npm packages a function imports must also be dependencies in this folder's package.json.
import { execSync } from "node:child_process";
import { cpSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const landing = fileURLToPath(new URL("..", import.meta.url));
const artifacts = JSON.parse(readFileSync(join(landing, "src/artifacts.json"), "utf8"));
const functions = join(landing, "netlify/functions");
rmSync(functions, { recursive: true, force: true });
mkdirSync(functions, { recursive: true });

for (const { slug } of artifacts) {
  const dir = join(landing, "..", slug);
  const run = (cmd) => execSync(cmd, { cwd: dir, stdio: "inherit" });
  if (!existsSync(join(dir, "node_modules"))) run("npm ci");
  run("npm run build");
  const out = join(landing, "dist", slug);
  cpSync(join(dir, "dist"), out, { recursive: true });
  console.log(`${slug}: copied to dist/${slug}/`);
  const own = join(dir, "netlify/functions");
  for (const file of existsSync(own) ? readdirSync(own) : []) {
    copyFileSync(join(own, file), join(functions, `${slug}-${file}`));
    console.log(`${slug}: function ${file} copied to netlify/functions/${slug}-${file}`);
  }
}
