---
status: done # planned | in-progress | done | dropped
---

# Loaders of its own: drops for an area, a core for a control

## Goal

The loaders of the kit were those of the scaffold it came from. It now has seven drawings of its
own identity, all of them for a control or for an area: `core` is the one of a control and `drops`
the one of an area. It revisits
[the twelve drawings](2026-11-28-spinner-variants.md) and
[the loader of an area](2026-11-28-loading-long-wait.md).

## Plan

- [x] Specs: `LoaderMark`, `Spinner`, its variants, `Loading`, the catalog
- [x] `internal/loader-mark/`: the drawing alone, shared by `Spinner` and `Loading`
- [x] `Spinner`: `core` by default; eleven of the twelve old drawings go, `ripple` stays
- [x] `Loading`: `variant`, `drops` by default; `LoadingOverlay` and the veil of `DataTable` too
- [x] The catalog, the README and the skill

## Decisions

- `core` for a control and `drops` for an area, any of the seven for both · chosen by the owner
  over a gallery of samples
- Eleven of the twelve old drawings are gone, with no alias; `ripple` stays · asked for · a
  `variant` that is gone no longer compiles. The ring drawn for a spinner without a variant went too
- One drawing for both components, in `internal/loader-mark/` · two copies of seven drawings
- `mark` still works: the light of `squircle` goes around the logo, as the arc did
- `LoadingOverlay` and the veil of a table draw `drops` at 24 px · at 16 px the two drops are a dot
- `Loading fill` (`screen`, `page`) centers the wait of a page in its height, which stood at the top ·
  asked for · on its own prop and not on `size='lg'`, which also goes inside a card

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 260 files, 3,778 tests passed (3,780 with the two
  specs of `tile` added after it, run without coverage); coverage 98.43 % statements,
  95.74 % branches, 97.97 % functions, 99.13 % lines.
- Edge on the dev server: the seven drawings at 16, 24 and 40 px and in a `Loading`, in light and
  with forced colors (where a busy solid button showed none, and now does); with
  `data-motion='reduce'` each takes three times as long (`core` 7.2 s).
- Every moving part of the seven, sampled 20 times in 1.8 s at 16, 24, 40 and 56 px, takes 20
  different values, also with less motion and with forced colors. The first pass only looked at
  still pictures and missed that `orbits` and `squircle` jumped instead of running: Edge does not
  interpolate `stroke-dashoffset` from a `calc()` of numbers.

## Not included / assumptions

- At 16 px `orbits` loses detail; it reads well from 24 px.
- Not checked: Safari and Firefox.
