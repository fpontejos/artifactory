# tagpi

Svelte 5 + TypeScript + Vite + Tailwind 4 photo collage maker. Photos are arranged in a resizable grid, a freestyle canvas or a template, edited without changing the originals, and exported as a JPEG or PNG up to 4096 px on the longest edge.

Served at `/tagpi/` on the artifactory-apps Netlify site.

- The build output is one self-contained page, plus the files in `public/`: the web app manifest, its icons and the service worker. Fonts load from Google Fonts.
- An install button shows where the app can be added to the home screen: Chrome and Edge open their install prompt, and iOS shows the Share, Add to Home Screen steps. On phones it sits beside the floating tools button; on wide screens it is in the header. The button is absent once the app runs installed.
- `public/sw.js` caches the page and the fonts, so the app opens without a connection after one visit. The page is fetched from the network when there is one.
- Photos and the draft are stored in the browser's IndexedDB (database `tagpi`). Nothing is uploaded.
- HEIC photos are converted in the browser with `heic2any`.
- Export saves through a download link, and through the system share sheet where the browser can share files.
- On phones the tools (Photos, Layout, Text, Stickers, Draw) open from a floating button at the bottom left; wide screens keep the tab bar in the side dock.
- A photo in a cell or frame moves freely on both axes, zooms from 0.2× to 5× (below 1× the background shows around it) and turns to any angle. Drafts saved with the earlier pan model are rewritten on load (`upgradePans` in `src/lib/store.svelte.ts`).
- The browser's back button steps back through the screens that were opened (tool, step, export sheet), then opens a "Leave tagpi?" question instead of leaving at once (`src/lib/ui/ExitGuard.svelte`).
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

Netlify builds the whole site from `../landing` on every push to `main` (see `../netlify.toml`). That build runs `npm run build` here and copies `dist/` to `/tagpi/` on the site. The tile on the landing page comes from the entry in `../landing/src/artifacts.json`.

To see the app as it is served, with a working home button, run the site build:

```bash
cd ../landing
npm install
npm run build:site
npm run preview
```
