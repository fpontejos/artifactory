# Mermaid diagram picker

Svelte 5 + TypeScript + Vite + Tailwind 4 app that helps choose among the 33 Mermaid 12.4.0 diagram types.
Published artifact: https://claude.ai/artifact/UudXEDgwZfTFNA7UTi9i4k

- `bundle.html` is the built, self-contained page (open it in a browser; the live preview loads Mermaid 12.3.0 from jsDelivr).
- `src/data/taxonomy.json` holds all diagram data; it is the same file shipped in the /diagramaid skill.

Rebuild:

```bash
npm install
npm run bundle   # svelte-check, vite build, writes bundle.html
npm run dev      # local dev server
```
