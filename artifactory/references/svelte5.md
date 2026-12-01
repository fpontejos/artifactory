# Svelte 5 in this project

The template sets `compilerOptions.runes: true`, so every component uses runes. Plain Svelte only: this is not SvelteKit, so there are no `$app/*` imports, no `+page.svelte` routes, no `load` functions and no server code.

## Contents

- Syntax map from Svelte 4
- Props, events and bindings
- Snippets (child content)
- Shared state across components
- Effects
- Styles and motion

## Syntax map from Svelte 4

| Purpose | Write | Svelte 4 form | In runes mode the old form is |
|---|---|---|---|
| Reactive state | `let n = $state(0)` | `let n = 0` | not reactive |
| Derived value | `let d = $derived(n * 2)` | `$: d = n * 2` | a compile error |
| Side effect | `$effect(() => { ... })` | `$: { ... }` | a compile error |
| Props | `let { title } = $props()` | `export let title` | a compile error |
| Events | `onclick={fn}` | `on:click={fn}` | a deprecation warning |
| Child content | `{@render children()}` | `<slot />` | a deprecation warning |
| Mounting | `mount(App, { target })` | `new App({ target })` | a runtime error |

Deprecation warnings do not fail `npm run bundle`, but use the new forms: mixing `on:click` and `onclick` in one component is a compile error.

`$derived` takes an expression. For a multi-statement computation use `$derived.by(() => { ...; return value; })`.

Arrays and plain objects in `$state` are deeply reactive: `items.push(x)` and `user.name = "A"` update the page. Classes, `Map` and `Set` are not proxied; import `SvelteMap` and `SvelteSet` from `svelte/reactivity` for reactive versions.

## Props, events and bindings

Type props inline or with an interface. Events are callback props; there is no `createEventDispatcher`.

```svelte
<script lang="ts">
  let { value = $bindable(0), onchange }: { value?: number; onchange?: (n: number) => void } = $props();

  function bump(by: number) {
    value += by;
    onchange?.(value);
  }
</script>

<button type="button" onclick={() => bump(-1)} aria-label="Decrease">−</button>
<output>{value}</output>
<button type="button" onclick={() => bump(1)} aria-label="Increase">+</button>
```

A parent binds with `<Stepper bind:value={qty} />`. A prop is only bindable when declared with `$bindable()`.

`$state(prop)` copies the prop once, at creation. A value that should keep following a prop is `$derived(prop)`. The compiler flags the first form with `state_referenced_locally`; it is correct only when an initial value is what is wanted.

## Snippets (child content)

Content between a component's tags arrives as the `children` prop. Named regions are snippets passed as props.

```svelte
<!-- Card.svelte -->
<script lang="ts">
  import type { Snippet } from "svelte";

  let { title, children, footer }: { title: string; children: Snippet; footer?: Snippet } = $props();
</script>

<section class="rounded-lg border border-line bg-surface p-4">
  <h2 class="font-display text-lg font-semibold">{title}</h2>
  {@render children()}
  {#if footer}<footer class="mt-3 text-sm text-muted">{@render footer()}</footer>{/if}
</section>
```

```svelte
<Card title="Overview">
  <p>Body content</p>
  {#snippet footer()}Updated today{/snippet}
</Card>
```

Snippets can take arguments (`{#snippet row(item: Item)}`, `{@render row(item)}`), which replaces slot props.

## Shared state across components

Put shared state in a module named `*.svelte.ts`. Runes compile only in `.svelte`, `.svelte.ts` and `.svelte.js` files. In a plain `.ts` file a rune passes the build and then throws `$state is not defined` when the page loads, so the file name matters.

A module cannot export a `$state` variable that it reassigns (`state_invalid_export`). Export an object and mutate its properties:

```ts
// src/lib/cart.svelte.ts
export type Item = { id: string; price: number; qty: number };

export const cart = $state({ items: [] as Item[] });

export function total() {
  return cart.items.reduce((sum, item) => sum + item.price * item.qty, 0);
}
```

Components import `cart` and read `cart.items` directly; reads in markup or in `$derived` update when it changes. For a single value, export an object with a getter and setter, or a class with `$state` fields.

Stores from `svelte/store` still work, but a `.svelte.ts` module is simpler and typed, so prefer it for new code.

## Effects

`$effect` runs after the DOM updates and re-runs when any state it read changes. Use it for work outside Svelte's rendering: drawing to a canvas, starting a timer, syncing to storage. Return a function to clean up.

```ts
$effect(() => {
  const id = setInterval(() => (now = Date.now()), 1000);
  return () => clearInterval(id);
});
```

Compute values with `$derived`, not by assigning state inside an effect. An effect that writes state it also reads loops.

## Styles and motion

- `<style>` in a component is scoped to it. Tailwind utilities and scoped styles mix freely. Inside `<style>`, use the theme's CSS variables directly (`color: var(--accent)`).
- `svelte/transition` (`fade`, `fly`, `slide`), `svelte/animate` (`flip`) and `svelte/motion` (`Spring`, `Tween`) ship with Svelte and need no install.
- A keyed `{#each items as item (item.id)}` keeps DOM and component state attached to the right item when the list reorders.
