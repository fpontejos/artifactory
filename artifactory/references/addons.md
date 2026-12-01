# Optional packages

The template installs no component library, so the bundle starts near 35 kB. Add packages only when the app uses them. Each entry below was installed, built and bundled with this template.

## Bits UI: accessible headless components

```bash
npm i bits-ui
```

Dialog, popover, select, combobox, tabs, tooltip, accordion, menu and more, with keyboard handling and focus management. Components are unstyled; style them with Tailwind classes and the theme tokens. Adds roughly 70 kB to the bundle for a dialog.

```svelte
<script lang="ts">
  import { Dialog } from "bits-ui";
</script>

<Dialog.Root>
  <Dialog.Trigger class="rounded-md border border-line px-3 py-2">Delete</Dialog.Trigger>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 bg-black/50" />
    <Dialog.Content
      class="fixed left-1/2 top-1/2 w-[min(90vw,24rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg bg-surface p-6"
    >
      <Dialog.Title class="font-display text-lg font-semibold">Delete this item?</Dialog.Title>
      <Dialog.Description class="text-muted">This cannot be undone.</Dialog.Description>
      <Dialog.Close class="mt-4 rounded-md bg-accent px-3 py-2 text-accent-ink">Cancel</Dialog.Close>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
```

Control open state with `bind:open` on `Dialog.Root`. For a single simple dialog, the native `<dialog>` element with `showModal()` needs no package.

## Lucide: icons

```bash
npm i @lucide/svelte
```

```svelte
<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
</script>

<Check size={16} aria-hidden="true" />
```

Import each icon from its own path so only the icons used are bundled.

## d3: charts

```bash
npm i d3 @types/d3
```

Use d3 for scales, shapes and layouts, and let Svelte render the SVG, so the chart stays reactive and themeable:

```svelte
<script lang="ts">
  import { scaleLinear, line } from "d3";

  let { points }: { points: [number, number][] } = $props();
  const x = scaleLinear([0, 10], [0, 300]);
  const y = scaleLinear([0, 100], [120, 0]);
  let path = $derived(line()(points.map(([a, b]) => [x(a), y(b)])) ?? "");
</script>

<svg viewBox="0 0 300 120" class="w-full">
  <path d={path} fill="none" stroke="var(--accent)" stroke-width="2" />
</svg>
```

Do not use `d3.select(...).append(...)` on elements Svelte renders. Color chart text and marks from the theme tokens so both themes work. If the `dataviz` skill is listed, read it before designing a chart.

## Vitest: unit tests for logic

```bash
npm i -D vitest
npx vitest run
```

Worth adding when the app has logic that can be wrong on its own: parsing, scoring, date or money math. Put tests in `tests/`, outside `src/`, so they stay out of the type-check and the bundle. They import app code through the `@/` alias, including `.svelte.ts` modules:

```ts
// tests/total.test.ts
import { expect, test } from "vitest";
import { total } from "@/lib/cart.svelte";

test("empty cart totals zero", () => expect(total()).toBe(0));
```
