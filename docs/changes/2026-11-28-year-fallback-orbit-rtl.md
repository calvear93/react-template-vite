---
status: done # planned | in-progress | done | dropped
---

# A year that is no year counts from 1970; the dot of `orbit` holds right to left

## Goal

Two defects of the kit.

- `addToIsoYear` answered the text `NaN` for a value that is no year (an empty one, a corrupt
  one): `Number(value)` gave `NaN` and nothing stopped it. `addToIsoMonth` starts from 1970-01 in
  that case.
- The dot of the `orbit` spinner was centered with `inset-inline-start: 50%` and
  `translate: -50% 0`. On a page written right to left the start is the right edge and the shift
  still goes to the left: the dot sat a whole width of its own off the middle, and wobbled as the
  ring turned.

## Plan

- [x] Spec first, failing: `addToIsoYear` of `nada`, an empty text, `26` and `2026-11`
- [x] `components/calendar/period.model.ts`: `addToIsoYear` counts from 1970 when `isIsoYear` says
      the text is no year
- [x] `components/spinner/Spinner.module.css`: the dot of `orbit` placed half its width back from
      the middle, with no `translate`

## Decisions

- 1970 for a text that is no year · it is where `addToIsoMonth` starts; one rule for both
- A text of fewer than four digits is no year either (`26` counted as the year 26 before) · it is
  what `isIsoYear` says everywhere else in the kit
- The dot placed by `calc()`, with no shift to mirror · `comet` centers its dot the same way; a
  variable that changes sign with `:dir(rtl)` is one more thing to keep

## Verification

- Before the fix the four new cases failed; they pass after it, and the cases there were pass
  untouched.
- Gate: `pnpm lint` 0 errors (3 warnings, none in these files), `pnpm stylelint` clean,
  `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 200 files, 2,870
  tests passed (2,866 before).
- Edge on the catalog (`vite` dev server, the page of actions), no console errors: the twelve
  variants each have running animations (`getAnimations()`, not the name of the animation) and
  their paint changes between two samples; the dot of `orbit` sits 0.01 px from the middle of its
  ring left to right and with `dir='rtl'`, `translate: none`.

## Not included / assumptions

- No page of the kit is written right to left today; the dot is right for the day one is.
