---
status: done # planned | in-progress | done | dropped
---

# An upward shadow in the shadow scale: `--ui-shadow-side-bottom`

## Goal

The shadow scale gets the shadow of a surface at the bottom edge of what scrolls, cast upwards, in
the light and the dark tokens; `ActionBar` uses it instead of the raw offsets of its own
`--ui-action-bar-shadow`.

## Plan

- [x] Spec first: the token is declared in `tokens/primary.css` and `themes/dark.css`, and the
      ActionBar casts it when stuck (no shadow of its own built from `--ui-color-shadow`)
- [x] Token in both stylesheets; `ActionBar.module.css` uses it
- [x] Lib README tokens table and `ui-core` skill rule
- [x] Gate and browser check

## Decisions

- Named `--ui-shadow-side-bottom` · its siblings `side-start` / `side-end` name the edge the surface
  sits at and cast inwards; this one sits at the bottom and casts up. `--ui-shadow-up` would name a
  direction, which no other step of the scale does. Physical `bottom` rather than `block-end`:
  `start` / `end` are logical because the inline axis flips with RTL, the block axis does not here
- Light: the ActionBar's offsets (`0 -2px 6px` + `0 -12px 28px -12px`) at 6 % and 18 % of
  `--ui-color-shadow`, the alphas of this kit's `side-start` / `side-end` · one scale (the bar's
  own shadow was 8 % / 22 %, a shade darker) Dark: the same offsets in black at 0.5 / 0.7, the
  alphas of the dark `side-*` shadows · the dark theme does not tint shadows with the ink. No lit
  top edge: the side shadows have none, and the bar has its own border
- High contrast keeps the theme's shadow, as for the rest of the scale
- The spec reads the stylesheets with `node:fs` · a spec gets a CSS Module as its classes even with
  `?raw`, and Vitest applies no CSS, so the token can only be checked as text

## Verification

- `vitest run` of `action-bar` passed (the token read from `tokens/primary.css` and
  `themes/dark.css`).
- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,268 tests passed (98.61 % statements, 95.99 % branches).
- Browser: `/ui/flows` in Edge (port 3011): the stuck bar's computed `box-shadow` is the token
  (light: black at 0.06 and 0.18 with offsets −2 / −12 px; dark: black at 0.5 and 0.7). No console
  error or warning.

## Not included / assumptions

- No `--ui-shadow-side-top` (a bar stuck at the top casting down): nothing in the kit needs it yet.
