---
status: done # planned | in-progress | done | dropped
---

# A filters card, an end for FilterBar and the work kit's fixes of 9 December

## Goal

The work template's kit gained, on 9 December, a `FilterPanel` (the filters in their own card,
with the actions on all of them), an `end` for `FilterBar` that takes the rest of the last row of
fields, and four fixes: the room of the clear button from the tokens, an error whose source has
an empty key that finds its row, an end that does not overflow when the bar narrows, and the
preview of a range calendar that follows the focus. They are ported by hand into this bilingual
kit.

## Plan

- [x] `Combobox` / `ListPicker`: the room for the clear button and the indicator is
      `calc(--ui-space-40 + --ui-space-24 + --ui-space-4)`, not `68px`
- [x] `EditableGrid`: `EditableGridErrorSource` (a key may be `null` / `undefined`); one
      `sourceValue` reads both the rows and the error, so a `null` key finds the row that lacks it
- [x] `FilterBar` `end`: `end-slot.model.ts` (`usedColumns`, `endSlotColumn`) and
      `useFilterBarEnd` place it in the rest of the last row when what it holds fits there, else in
      a row of its own; folded, it stays next to «Filters (n)»
- [x] `useFilterBarEnd` clears the place of the end before it measures, so a start past the
      explicit columns (left by a wider bar) does not add an implicit column and keep itself there
- [x] `FilterPanel`: `Card` + `FilterBar`, whose end holds `footer` and «Clear filters» (`onClear`,
      `clearDisplay`) / «Apply filters» (`showApply`); texts in `i18n/en.ts` and `i18n/es.ts`
      (`filterPanel`)
- [x] `Calendar` in range mode: `onBlur` lets the preview go when the focus leaves the days;
      `onMouseLeave` goes back to the preview of the focused day while the days hold the focus
- [x] Specs (the Spanish ones with `inChile()`, the English one in `i18n/english.spec.tsx`), the
      catalog example in English (`/ui/data`), the lib README rows and the `ui-core` skill row

## Decisions

- `FilterPanel` reads its texts with `useTexts().filterPanel` and passes the page's own `labels` to
  its `FilterBar`, which merges them with its own texts · one source of texts per language, as in
  the rest of this kit
- Nothing of the ACHS brand came with it: the work kit's `Logo`, its marks and `brand.css` stay out
  of this kit

## Verification

- Specs that failed before their change and pass after it: `editable-grid.store.spec.ts` (an error
  with a `null` / `undefined` key), `FilterBar.end.spec.tsx` (placed again from the explicit
  columns when the bar narrows) and `Calendar.range.spec.tsx` (the focus leaves the days; the
  pointer leaves while a day keeps the focus).
- Gate: `pnpm lint` 0 errors, 0 warnings; `pnpm stylelint` clean; `pnpm format`; `tsc --noEmit`
  clean; `pnpm test:dev --coverage --run` → 254 files, 3,707 tests passed (98.48 % statements,
  95.63 % branches); `pnpm build:dev` built.
- Manual, in Edge (playwright-core) on `/ui/data`:
    - At 1366 px and at 900 px the note and «Clear filters» take the rest of the row of the two
      fields (`3 / -1`).
    - At 390 px they stay next to «Filters».
    - Narrowing from 1440 px to 380 px and back, in steps of 10 px (213 widths), gives no
      horizontal overflow in either filter example.
- Manual, in Edge on `/ui/pickers`, the range calendar:
    - Two arrow keys preview 2 days, and the pointer over a later day previews 7.
    - When the pointer leaves, the preview goes back to the 2 days of the focus.
    - When the focus leaves the days, the preview goes away (0).
- No console error in any of these checks.

## Not included / assumptions

- The catalog shows the English texts; the Spanish ones («Limpiar filtros», «Aplicar filtros»)
  were checked by the specs, not in the browser.
