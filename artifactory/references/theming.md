# Theming and Tailwind 4

All theme code is in `src/app.css`. There is no `tailwind.config.js` and no PostCSS config; Tailwind runs through the `@tailwindcss/vite` plugin and detects class names automatically.

## How the viewer sets the theme

The artifact viewer sets `data-theme="dark"` or `data-theme="light"` on `<html>` when the person has chosen a theme, and sets nothing when they follow the system. A page therefore has to handle three cases: explicit dark, explicit light, and system preference. A `.dark` class is never applied, so the usual Tailwind class strategy does not work here.

## The three token blocks

`src/app.css` defines every token three times:

1. On bare `:root`: the complete light palette.
2. Under `@media (prefers-color-scheme: dark)`, on `:root:not([data-theme="light"])`: dark for system-preference viewers, unless they chose light.
3. On `:root[data-theme="dark"]`: dark for viewers who chose it.

Blocks 2 and 3 hold the same values. A token that exists in only one block is the common cause of unreadable text in one theme, so when adding a token, add it to all three. Each dark block also sets `color-scheme: dark` so native controls and scrollbars match.

Style elements through the tokens only. Do not put element rules inside the dark blocks.

A page that deliberately has one look can drop blocks 2 and 3 and set `color-scheme` and every color explicitly.

## Replacing the placeholder palette

The template's palette is a neutral placeholder. Choose 4 to 6 colors for the subject, per the platform's design guidance, and replace the values in all three blocks. Give the dark palette its own choices; do not just invert the light one. Check that `--accent` against `--bg` and `--accent-ink` against `--accent` stay legible in both.

## Tokens as Tailwind utilities

`@theme inline` maps tokens into Tailwind's namespaces:

| Mapping | Generates |
|---|---|
| `--color-surface: var(--surface)` | `bg-surface`, `text-surface`, `border-surface` |
| `--font-display: var(--face-display)` | `font-display` |
| `--radius-card: var(--card-radius)` | `rounded-card` |

To add a color: add `--name` to the three token blocks, then one `--color-name: var(--name);` line in `@theme inline`.

Name the `:root` variables outside Tailwind's namespaces (`--face-display`, not `--font-display`; `--surface`, not `--color-surface`). Otherwise the `@theme inline` line maps a variable to itself.

## The `dark:` variant

The template defines `dark:` with `@custom-variant` to match the two dark cases above, so `dark:border-white/10` works. Token-based classes such as `bg-surface` already switch with the theme and need no `dark:` prefix. Use `dark:` only for a difference tokens do not express.

## Fonts

Link Google Fonts in `index.html` (stylesheets from `fonts.googleapis.com` are allowed in the frame; other stylesheet hosts are blocked). Then set the faces in `:root` with a real fallback stack:

```css
--face-display: "Fraunces", Georgia, serif;
--face-body: "Public Sans", system-ui, sans-serif;
```

## Layout rules already in the template

- **Gutter on `#app`**: the side padding `max(16px, env(safe-area-inset-*, 0px))` is on `#app`, not `body`. Overlay libraries lock scrolling by rewriting `body` padding while a dialog is open, which would remove a gutter placed there.
- **Head meta**: `viewport-fit=cover` and `<meta name="claude:viewport-fit-sides" content="cover">` in `index.html` promise that safe-area gutter. Keep both or remove both.
- **Height**: `html` and `body` are `height: 100%`. Size a one-screen app from that, not from `100vh`.
- **Focus and motion**: a visible `:focus-visible` outline and a `prefers-reduced-motion` rule are included; keep them.

## Tailwind 3 habits that changed

- `shadow-sm` is now `shadow-xs`, `shadow` is `shadow-sm`, `outline-none` is `outline-hidden`.
- `@tailwind base/components/utilities` is replaced by the single `@import "tailwindcss";`.
- There is no `content` array to maintain.
