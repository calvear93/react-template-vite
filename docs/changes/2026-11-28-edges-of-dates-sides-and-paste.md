---
status: done # planned | in-progress | done | dropped
---

# The ends of what a date writes, the sides that follow the text, a paste that pastes nothing

## Goal

Three defects of ui-core found by a review of a project that uses these components, each with the
others of its kind:

- **Dates at the ends of four digits.** `addToIsoMonth('0000-01', -1)` answered `00-1-00`, a text
  that is no month. `addDays` and `addMonths` did the same past either end (`+010000-01`,
  `10000-01-15`), and for a year under 100 they answered a date of the 1900s
  (`addDays('0050-01-01', 1)` was `1950-01-02`): `Date.UTC` reads the years 0 to 99 as 1900 to 1999.
  The grid of a month and its label had the same reading, and a page of years could go past 9999.
- **Sides written for a text to the right.** The kit places things with logical properties, but ten
  rules still named a physical side: a `padding` or a `margin` of four values with two different
  sides, and two inset shadows that draw a bar at the left edge. In a text written to the left they
  stayed where they were. One more of the kind: the prefix of an `InputPhone` followed the text
  while its input, which the browser always writes to the right, did not.
- **A paste that pastes nothing.** `pasteBlock` from the last row the grid may have on kept a step
  to undo, told the page of a change, and added empty rows over the limit.

## Plan

- [x] Specs first, failing: the ends and the years under 100 for `addDays`, `addMonths`,
      `weekdayOf`, `isoDateParts`, `addToIsoMonth`, `monthDays`; a block pasted where no row fits
- [x] `format/iso-date.ts`: `utcDate` sets the year apart (`setUTCFullYear`); `addDays` and
      `addMonths` stop at `0000-01-01` and `9999-12-31`
- [x] `components/calendar/period.model.ts`: `addToIsoMonth` stops at `0000-01` and `9999-12`; new
      `addToIsoYear`, which `YearCalendar` moves with
- [x] `components/calendar/calendar.model.ts`: the grid and the label of a month through `utcDate`
- [x] `components/editable-grid/grid-edits.ts`: `pasteBlock` leaves before `remember()` when its
      block has no rows
- [x] The sides, measured in Edge before and after: `EditableGrid` (the row number and the bar of
      a row with an error), `DataTable` (the bar of a row that asks for attention), `AppShell` (the
      header and the head of the panel), `Drawer` (its header), `TagsInput`, `UserMenu`,
      `ListPicker` (its foot), `Toaster` (the close button), `InputPhone`

## Decisions

- Past an end, the end · a text of four digits cannot write the year before 0000 or after 9999, and
  every caller compares these texts as texts · throwing, which would turn a key pressed at the last
  month into an error of the page
- `utcDate` is exported and the calendar model uses it · one place knows how a year under 100 is
  set · a second copy of `new Date(Date.UTC(…))` in the model, with the same defect
- `0000-02-29` is now a date · the year 0000 is a leap one in the calendar the kit counts with; it
  was refused only because `Date.UTC` read 1900 in it
- `padding-block` / `padding-inline` instead of a physical shorthand; for the two bars, a
  `:dir(rtl)` rule with the shadow at the other side, as `Tree` has · an inset shadow has no logical
  form
- `InputPhone` is written to the right as a whole (`direction: ltr` on its root) · a phone number
  reads from its prefix on in any language, and the browser already writes a tel input that way ·
  turning the prefix alone, which would leave the room for it at the other side

## Verification

- Before the fixes the 25 new specs failed (`1950-01-02`, `+010000-01`, `00-1-00`, a grid of
  January of the year 50 that was the one of 1950, seven rows in a grid of six); they pass after
  them, and the specs there were pass untouched.
- Gate: `pnpm lint` 0 errors, `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 197 files, 2,807 tests passed (2,780 before).
- Edge on the catalog (`vite` dev server), every element of its ten pages whose two sides differ,
  read with `dir` on `<html>` to the right and to the left (a toast and a drawer open, a row marked
  with an error and one asking for attention):
    - before, these did not turn: the header and the head of the panel of the shell (12/24 and
      16/12 px), the header of a drawer (20/12), the row number of the grid (8/12) and its bar
      (3 px), the bar of a table row (3 px), the field of a tags input (8/0), the trigger of a user
      menu (16/10), the close button of a toast (margin 0/-6);
    - after, all of them do; to the right every value is the same as before, on every page.
- The foot of a list picker, which no page shows closed: an element given its class reads 16/6 to
  the right and 6/16 to the left.
- `InputPhone` to the left: before, its prefix sat 12 px from the right edge while the room for it
  (40 px) was at the left; after, the prefix is in its room, as to the right.

## Not included / assumptions

- The six weeks of January of the year 0000 and of December of 9999 still name, for the days of
  the neighbour month that fall out of the four digits, a text that is no date; a calendar opens
  there only when it is given such a limit.
- The travel of `Progress`, the shimmer of `Skeleton` and the direction of the icons stay as they
  are: the kit still does not claim to support languages written from right to left as a whole.
