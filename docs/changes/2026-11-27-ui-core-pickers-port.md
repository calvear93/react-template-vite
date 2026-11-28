---
status: done # planned | in-progress | done | dropped
---

# The kit's pickers gain periods, date and time, agenda, month and year

## Goal

Bring the pickers the sibling kit gained (round month arrows, a period in the Calendar,
DateRangePicker, DateTimePicker, TimeGrid, MonthPicker and YearPicker with their month and year
calendars, and the fix of a Field's context leaking into a picker's panel) into this kit, in its
own terms: every text in `i18n/en.ts` and `es.ts`, every field and message in the shape the
locale writes a date, a month or a period.

## Plan

- [x] Calendar: the month arrows are the round `Button` (`outlined`, `iconOnly`, `sm`); a range
      mode (`mode='range'`, `range` / `defaultRange` / `onRangeChange`) with its preview
- [x] DatePicker: its panel renders inside `FieldContext value={null}` (spec first: the field's
      id was on the calendar's selects too)
- [x] `internal/picker-field`: the shared field of the new pickers; `mask`, `read` and `show`
      take the locale of the render
- [x] `MonthCalendar`, `YearCalendar` (`PeriodGrid`, `period.model`), `MonthPicker`,
      `YearPicker`, `DateRangePicker` (+ `useDateRangePresets`, `DATE_RANGE_PERIODS`),
      `DateTimePicker`, `TimeGrid`, with their specs (as an app in Chile, plus other locales)
- [x] The catalog's pickers section: their examples, and those of TreeSelect and several files
- [x] Barrel, lib README, `ui-core` skill (snippets handed over), gate, browser

## Decisions

- **A month follows the locale's date without its day** (`monthPattern`: `11/2026` in the United
  States, `11-2026` in Chile, `2026/11` in Japan) · a fixed `mm-yyyy` would read a US month as the
  sibling kit's Chilean one
- **A period and a date and time are written as two locale dates** (and `hh:mm` in 24 hours, as
  the TimePicker) · the same reading the DatePicker already has
- **The presets are periods with an id** (`DATE_RANGE_PERIODS`), named by `useDateRangePresets()`
  in the language of the page · a constant with labels would freeze one language
- **The messages say the shape through `{format}` and `{example}`**, as the DatePicker's do · a
  shape written in a message would be wrong in every other locale
- **The DatePicker keeps its own field** (not moved onto `picker-field`) · a port, not a rewrite of
  a component already right; the new pickers share `picker-field` from the start

## Verification

- Specs of calendar, date-picker, picker-field, date-range-picker, date-time-picker, time-grid,
  month-picker and year-picker pass; the catalog's pickers section passes with the barrel's exports.
- Gate (every part integrated): `pnpm lint` 0 errors (3 warnings, all older: `Dialog.spec.tsx`
  543/552 and `Tabs.tsx` 153), `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 196 files, 2,757 tests passed (99.17 % statements).
- Browser: Edge on the catalog (`/ui/<section>`, port 3008), light and dark, 1280 and 390 px: the
  27 new examples render with no console error; the round steps of the calendars and the
  paginations measure 36 × 36.

## Not included / assumptions

- `Button`'s icon-only padding (a small round button 36 × 38) is the owner of `button/`'s.
