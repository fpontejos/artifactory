# tagpi (collage studio)

Svelte 5 + TypeScript + Vite + Tailwind 4 photo collage maker. Photos are arranged in a resizable grid, a freestyle canvas or a template, edited without changing the originals, and exported as a JPEG or PNG up to 4096 px on the longest edge.

Served at `/collage-studio/` on the artifactory-apps Netlify site.

- The build output is one self-contained page. Fonts load from Google Fonts; nothing else is fetched.
- Photos and the draft are stored in the browser's IndexedDB (database `collage-studio`). Nothing is uploaded.
- HEIC photos are converted in the browser with `heic2any`.
- Export saves through a download link, and through the system share sheet where the browser can share files.
- The header has a home button that links to `/`, the landing page of the site.
- `src/kala/` holds the KALA design-system tokens and component classes the interface uses.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run check    # svelte-check
npm run bundle   # svelte-check, vite build, writes bundle.html
```

`bundle.html` is the built page, for opening straight from disk. It is not committed.

## Deploy

Netlify builds the whole site from `../landing` on every push to `main` (see `../netlify.toml`). That build runs `npm run build` here and copies `dist/index.html` to `/collage-studio/` on the site. The tile on the landing page comes from the entry in `../landing/src/artifacts.json`.

To see the app as it is served, with a working home button, run the site build:

```bash
cd ../landing
npm install
npm run build:site
npm run preview
```
