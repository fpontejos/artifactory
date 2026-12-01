---
name: artifactory
description: Build elaborate, multi-component HTML artifacts as a Svelte 5 project (TypeScript, Vite, Tailwind 4) bundled into one self-contained HTML file. Use whenever the user types /artifactory, asks for an artifact, app, tool, dashboard or game built with Svelte, or wants a multi-file artifact with components, shared state or npm packages and has not asked for React. Not for single-file pages that need no build step, and not for SvelteKit sites or Svelte projects that are not artifacts.
---

# Artifactory

Build an artifact as a Svelte 5 project, bundle it into one self-contained HTML file, and publish that file.

**Stack**: Svelte 5 in runes mode, TypeScript 6, Vite 8, Tailwind CSS 4, `vite-plugin-singlefile`. Needs Node ^20.19 or >=22.12 and npm.

An artifact is a single HTML document served in a sandboxed frame, so the whole app (script, styles, images, data) has to end up inlined in one file. The bundled template and scripts handle that; the work is writing the app.

## Bundled resources

Paths are relative to this skill's base directory.

| Path | What it is | When to use it |
|---|---|---|
| `scripts/init.sh` | Creates a project from the template and installs dependencies | Once, at the start |
| `scripts/package-source.sh` | Tars the editable source | Only when the user asks for the source |
| `assets/template/` | The project `init.sh` copies | No need to read it; inspect the generated project instead |
| `references/svelte5.md` | Runes syntax, component and shared-state patterns | Before writing any `.svelte` file |
| `references/theming.md` | Theme tokens, dark mode, Tailwind 4 setup, fonts | Before editing `src/app.css` or choosing a palette |
| `references/artifact-frame.md` | What the frame blocks, with working patterns for routing, storage, assets | When the app has several views, saves anything, loads images or data, or uses clipboard, forms or dialogs |
| `references/addons.md` | Tested optional packages: components, icons, charts, tests | When the app needs one of them |
| `references/troubleshooting.md` | Errors seen with this stack and their fixes | When a build or the rendered page fails |

## Workflow

### 1. Read the platform guidance

The Artifact tool owns the page contract and the design guidance, and both change over time. Read them before designing: the `artifact-design` skill where it is listed, otherwise the Artifact tool's `guide` topics `pages` and `design`. Where that guidance and this skill disagree, follow the guidance.

If the app must keep data between visits, share state between viewers, accept files, or use a device, also read the tool's capabilities description. Those features come from runtime capabilities, and browser APIs alone cannot provide them.

### 2. Scaffold

```bash
bash <skill-base-dir>/scripts/init.sh <project-name>
cd <project-name>
```

The project name is lowercase letters, digits and hyphens. The generated project has `src/App.svelte`, `src/main.ts`, `src/app.css`, an example `src/lib/Counter.svelte`, and `dev`, `check`, `build` and `bundle` npm scripts.

### 3. Write the app

- Read `references/svelte5.md` first. The project compiles in runes mode, where `export let` and `$:` are compile errors, so Svelte 4 habits fail the build.
- Replace `src/App.svelte` and delete the example `Counter.svelte`.
- Set the `<title>` in `index.html` to a real two-to-four-word name; it becomes the artifact's name.
- Replace the placeholder palette in `src/app.css` with one chosen for the subject, keeping the file's structure (`references/theming.md` explains why the structure matters).
- Check `references/artifact-frame.md` for anything that touches routing, storage, assets, network or browser dialogs. Those fail silently in the frame, so they are cheaper to get right up front than to debug after publishing.
- Open the app in a realistic working state with real or clearly marked example content, as the design guidance asks.

### 4. Bundle

```bash
npm run bundle
```

This runs `svelte-check`, then `vite build`, then a check of the output, and writes `bundle.html`. It fails without writing the file when there is a type or template error, or when the page references a script or stylesheet the artifact frame would block. It warns about local image references and a placeholder `<title>`.

Fix errors at their source. The check exists because a blocked resource produces no error in the published page, only a broken one.

### 5. Look once (optional)

The design guidance allows one look at the rendered page and one pass of fixes before publishing. With a headless browser:

```bash
google-chrome --headless=new --no-sandbox --window-size=400,800 --screenshot=shot.png "file://$PWD/bundle.html"
```

Phone width (about 400px) shows layout problems soonest. Then publish; the user is waiting for a link, and further polish is theirs to request.

### 6. Publish

Publish `bundle.html` with the Artifact tool as the artifact's `index.html`, using the page's `<title>` as the title and a one-word icon. To update an artifact, rebuild and republish the same file against it. Where no Artifact tool is available, send `bundle.html` to the user as a file.

### 7. Package the source (only on request)

When the user asks for the editable code, run this from the project root after publishing:

```bash
bash <skill-base-dir>/scripts/package-source.sh
```

It writes `<project-name>-src.tar.gz` beside the project. The recipient runs `npm install && npm run bundle`.
