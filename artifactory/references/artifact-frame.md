# Working inside the artifact frame

A published artifact runs in a sandboxed frame under a content security policy. Blocked things fail without an error on the page, so follow these patterns from the start. The Artifact tool's `pages` guidance is the authority; this file shows how to meet it in Svelte.

## Contents

- Views and routing
- Remembering state in the browser
- Images and other assets
- Data and network
- Dialogs, forms, clipboard, links
- Scripts and stylesheets from CDNs

## Views and routing

Only a plain `#name` passes between the artifact's URL and the page. `#/path`, `#key=value`, query strings and `pushState` paths do not, so path routers do not work. Keep the view in shared state and mirror it in the hash:

```ts
// src/lib/route.svelte.ts
const VIEWS = ["overview", "costs", "team"] as const;
export type View = (typeof VIEWS)[number];

function read(): View {
  const name = location.hash.slice(1);
  return (VIEWS as readonly string[]).includes(name) ? (name as View) : VIEWS[0];
}

export const route = $state({ view: read() });

window.addEventListener("hashchange", () => (route.view = read()));

export function go(view: View) {
  location.hash = view; // fires hashchange, which updates route.view
}
```

```svelte
{#if route.view === "overview"}<Overview />{:else if route.view === "costs"}<Costs />{:else}<Team />{/if}
```

Name views with ASCII letters, digits and hyphens. Avoid `settings`, `sidebar`, `customize`, `upgrade`, `downloads` and `comment-*`, which claude.ai reserves. Route on the hash only when views are worth linking to; keep other UI state in components.

## Remembering state in the browser

`localStorage` belongs to one viewer in one browser, may be missing, and can throw. Use it only for conveniences (a remembered tab, a filter, an unsent draft), and make the page work without it:

```ts
// src/lib/persisted.svelte.ts
export function persisted<T>(key: string, initial: T) {
  let value = $state<T>(initial);
  try {
    const raw = localStorage.getItem(key);
    if (raw !== null) value = JSON.parse(raw) as T;
  } catch {
    // storage missing, blocked or holding unparsable data: keep the initial value
  }
  return {
    get current() {
      return value;
    },
    set current(next: T) {
      value = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // not persisted; the in-memory value still updates
      }
    },
  };
}
```

```ts
const seats = persisted("seats", 3); // read seats.current, assign seats.current = 4
```

State that must last, reach other viewers or devices, or be read back by Claude needs an Artifact runtime capability. If none is available, tell the user what will not persist; do not simulate it.

## Images and other assets

Remote images do not load, and files in `public/` are not inlined, so both produce broken images. Import assets from `src/`; the single-file plugin turns them into `data:` URIs:

```svelte
<script lang="ts">
  import logo from "@/assets/logo.png";
</script>

<img src={logo} alt="Company logo" width="120" />
```

Prefer inline SVG in markup for icons and simple graphics. Do not add a favicon link. Every inlined asset adds to the page size (limit 16 MiB), so resize large images before importing.

## Data and network

`fetch`, `XMLHttpRequest` and `WebSocket` to other hosts are blocked. Bundle data with the app:

```ts
import rows from "@/data/rows.json";
```

For data from the user's connected tools, or a question to Claude at runtime, use an Artifact runtime capability.

## Dialogs, forms, clipboard, links

- `alert`, `confirm`, `prompt` and `window.print` are ignored. Build confirmation as a component (see the dialog in `addons.md`).
- A form has nowhere to submit. Handle it in script:
  ```svelte
  <form onsubmit={(event) => { event.preventDefault(); save(); }}>
  ```
- Downloads started by the page are blocked. Offer a Copy button where an export would go.
- Clipboard writes, fullscreen and audio playback work only from a click handler, and can be refused:
  ```ts
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      copied = false;
    }
  }
  ```
- Link to other sites with a plain `<a href>`; `window.open` fails for most viewers. Show an email address or phone number as text beside any `mailto:` or `tel:` link.
- Camera, microphone and location are unavailable without a capability; a file input works in their place.

## Scripts and stylesheets from CDNs

Install libraries from npm so they are bundled; that is the reason for the build step. If a `<script src>` is added to `index.html`, only these hosts load: `cdnjs.cloudflare.com`, `cdn.jsdelivr.net/npm/`, `unpkg.com`, `cdn.tailwindcss.com`, `code.jquery.com`, `cdn.plot.ly`. Stylesheets load only from `fonts.googleapis.com`. `npm run bundle` fails on anything else.
