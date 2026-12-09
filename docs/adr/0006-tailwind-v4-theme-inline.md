# ADR 0006 — Tailwind CSS v4 via `@theme inline`

- **Status:** Accepted
- **Date:** 2026-12-09
- **Supersedes:** nothing
- **Related:** ADR 0004 (frontend UI structure)

## Context

The project shipped Tailwind CSS 3 with a JS config (`tailwind.config.js`).
Version 4 removes the JS-based theme in favour of a CSS-first `@theme` block
and stops shipping Autoprefixer (vendor prefixing is built in).

Two properties of this codebase made the migration non-trivial:

1. **The white-label brand palette is injected at runtime.**
   `BrandService::cssVariables()` writes channel triplets into an inline
   `<style>` block in `app.blade.php`:

   ```css
   :root { --color-primary-500: 220 38 38; }
   ```

   `design-tokens.css` seeds the same names with fallback triplets. Utilities
   must therefore reference `rgb(var(--color-primary-*))` and resolve at *use*
   time — a baked-in hex value would freeze the colour at build time and break
   Settings → Branding.

2. **`design-tokens.css` is not Tailwind-aware.** It hand-writes utilities
   (`.animate-pulse-subtle`, `.animate-slide-in`, `.animate-count`) and its own
   `:root` / `.dark` token blocks.

## Decision

Use Tailwind v4 with a CSS-first theme, and declare the brand palette with
**`@theme inline`**:

```css
@theme inline {
    --color-primary-600: rgb(var(--color-primary-600));
}
```

`inline` is the load-bearing keyword. Without it, Tailwind copies the
declaration into `@layer theme { :root, :host { … } }`, producing the
self-referential `--color-primary-600: rgb(var(--color-primary-600))`; every
brand utility then resolves to nothing and the app silently falls back to the
`design-tokens.css` triplet. With `inline`, the value is substituted into each
utility instead:

```css
.bg-primary-600 { background-color: rgb(var(--color-primary-600)); }
```

which picks up whatever BrandService injected.

The same treatment applies to the `success` / `warning` / `danger` ramps,
because `design-tokens.css` already defines those names as triplets.

Other migration points:

- `@import 'tailwindcss'` replaces the three `@tailwind` directives.
- `darkMode: 'class'` becomes `@custom-variant dark (&:where(.dark, .dark *))`.
- `@plugin "@tailwindcss/forms"` replaces the JS plugin import.
- `tailwind.config.js` keeps only `content` (Blade + JSX globs).
- `autoprefixer` is dropped; `postcss.config.js` loads `@tailwindcss/postcss`.
- `duration-250` becomes a custom `@utility` (v4 has no duration theme key).
- Animations that `design-tokens.css` already defines are **not** declared in
  `@theme`; doing so emitted two competing `.animate-*` rules whose winner
  depended on source order.

## Consequences

**Good**

- One stylesheet import; no Autoprefixer dependency.
- Brand theming still works with zero rebuild, verified in a real browser
  (`bg-primary-600`, `text-primary-500`, `bg-primary-foreground`, dark variant,
  and the `/50` opacity modifier all resolve to the injected colour).
- `resources/js/build/stylesheet.test.js` guards the `inline` keyword and the
  single-emission of the hand-written animation utilities, so a regression
  fails CI instead of shipping an off-brand palette.

**Costs**

- CSS grew from 124.4 kB to 154.1 kB raw (19.2 → 22.1 kB gzip). The increase is
  v4's `@property` declarations for the `--tw-*` custom properties, not extra
  utilities.
- `@theme inline` is easy to "clean up" into a plain `@theme`; the comment in
  `app.css` and the test exist specifically to prevent that.
- Any future token that shares a name with a `design-tokens.css` variable must
  also be `inline`, or it will be shadowed.

**Second failure mode: built-in palette collisions.** `design-tokens.css`
originally declared `--color-slate-*` as raw channel triplets. Tailwind v4
emits the `:root` rule from that file into `@layer utilities`, which outranks
the `@layer theme` block holding Tailwind's own `oklch(...)` values. The
triplet won, and because `226 232 240` is not a valid colour, the result was:

- `bg-slate-*` → invalid `background-color` → transparent surfaces;
- `border-slate-*` → fell through to `--color-slate-900` → near-black outlines.

Visually this read as "everything is a hard border", because every neutral
panel lost its fill while its outline darkened. It was invisible to the build
and to the original tests — only a headless-Chromium computed-style check
caught it. The slate declarations are now removed, and
`stylesheet.test.js` asserts that no built-in Tailwind palette name is
overridden by a raw triplet. Known trap: Prettier reformats this file to
4-space indent and balloons the diff; `npm run format` only covers
`resources/js`, so leave the CSS alone.

## Verification

Checked against the built stylesheet in headless Chromium with the brand block
injected *after* the bundle, matching `app.blade.php`. The order matters: a
brand block placed before the stylesheet loses to `design-tokens.css` and gives
a false negative.
