# Mermaid diagram picker

Svelte 5 + TypeScript + Vite + Tailwind 4 app that helps choose among the 33 Mermaid 12.4.0 diagram types.

Live at https://artifactory-apps.netlify.app/mermaid-diagram-picker/

The app was prototyped as a claude.ai artifact (https://claude.ai/artifact/UudXEDgwZfTFNA7UTi9i4k). That artifact is not kept in step with this source; the Netlify site is the published version.

- The build output is one self-contained page. The live preview loads Mermaid 12.3.0 from jsDelivr.
- `src/data/taxonomy.json` holds all diagram data; it is the same file shipped in the /diagramaid skill.
- `docs/diagram-taxonomy.md` describes the taxonomy.
- The header has a theme toggle (the choice is saved in browser storage) and a home button that links to `/`, the landing page of the site.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run check    # svelte-check
npm run bundle   # svelte-check, vite build, writes bundle.html
```

`bundle.html` is the built page, for opening straight from disk. It is not committed.

## Deploy

Netlify builds the whole site from `../landing` on every push to `main` (see `../netlify.toml`). That build runs `npm run build` here and copies `dist/index.html` to `/mermaid-diagram-picker/` on the site. The tile on the landing page comes from the entry in `../landing/src/artifacts.json`.

To see the picker as it is served, with a working home button, run the site build:

```bash
cd ../landing
npm install
npm run build:site
npm run preview
```
