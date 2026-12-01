# Troubleshooting

Each entry gives the symptom, the cause, and the fix.

## Build errors (`npm run bundle`)

**`Cannot use export let in runes mode` (`legacy_export_invalid`)**
Svelte 4 props syntax. Use `let { name } = $props()`.

**`$: is not allowed in runes mode` (`legacy_reactive_statement_invalid`)**
Svelte 4 reactive statement. Use `$derived` for a value, `$effect` for a side effect.

**`Cannot export state from a module if it is reassigned` (`state_invalid_export`)**
A `.svelte.ts` module exports a `$state` variable that it also reassigns. Export an object and mutate its properties, or export functions that read and write the value. See "Shared state" in `svelte5.md`.

**`state_referenced_locally` warning**
A prop is copied into `$state` once. Use `$derived(prop)` if the value should follow the prop. Leave it if an initial value is intended.

**`Cannot find name 'node:...'` or a type error on a Node import**
Browser code in `src/` cannot use Node modules. `vite.config.ts` is deliberately outside the type-check; do not add it to `tsconfig.json`'s `include`.

**`error: script not loadable` / `stylesheet not loadable`**
`index.html` references a script or stylesheet host the artifact frame blocks. Install the library from npm and import it, or for CSS, import the stylesheet from `src/` so it is inlined.

**`warning: will not load`**
A local image or favicon is referenced by path. Import the image from `src/` so it is inlined, and remove any favicon link.

**npm install fails with `ERESOLVE`**
A newly added package wants a different major of Svelte or Vite. Check its peer dependencies and pick a release that supports Svelte 5; do not pass `--force`.

## Page loads but is wrong

**Blank page, console shows `$state is not defined`**
A rune is used in a plain `.ts` file. The build does not catch this. Rename the file to `.svelte.ts` and update its imports.

**Blank page, other console error**
Open `bundle.html` in a browser and read the console. Code that reads `localStorage` at module top level and throws is a common cause; wrap it as in `artifact-frame.md`.

**A value on screen does not update**
The variable is a plain `let`, not `$state`; or a `Map`, `Set` or class instance is mutated (use `SvelteMap`/`SvelteSet`, or `$state` fields in the class); or a prop was copied into `$state` and no longer follows the parent.

**`dark:` utilities never apply, or one theme is unreadable**
The `@custom-variant dark` block in `src/app.css` was removed or replaced with a `.dark` class strategy, or a token is missing from one of the three theme blocks. See `theming.md`.

**The side gutter disappears while a dialog is open**
The gutter was moved from `#app` to `body`. Move it back.

**Works locally, broken after publishing**
Something the frame blocks: a remote image, a `fetch` to another host, a path-based route, `alert`/`confirm`, a download. See `artifact-frame.md`.
