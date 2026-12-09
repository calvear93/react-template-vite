---
status: done # planned | in-progress | done | dropped
---

# Worklists, trends, an agenda and long trees

## Goal

The work template's kit gained, on 8 December, what a worklist and a clinical screen were missing:
a `DataTable` that says it loads or failed, selects rows and hides columns; a `FilterBar` that
folds on a phone; `LineChart` and `Sparkline`; `EventCalendar`; the flags of a `PatientBanner`;
a search by words shared by every list; and a `Tree` that draws only the rows in sight. Ported by
hand into this bilingual kit.

## Plan

- [x] `DataTable`: `status` + `error` + `onRetry`, `selectable` + `selected` / `onSelectedChange` +
      `bulkActions` (`isRowSelectable`, `getRowLabel`), `columnMenu` + `hiddenColumns` + `density`
      (`storageKey`); `data-table.hook.ts`, `data-table.model.ts`, `DataTableColumnMenu.tsx`
- [x] `FilterBar`: `activeCount`, `foldBelow`: narrow, its fields move into a `Drawer` behind
      «Filters (n)»
- [x] `LineChart`, `Sparkline` (`chart/line-chart.model.ts`): series by marker and dash, `null`
      breaks the line, `reference`, `fit`
- [x] `EventCalendar` (month and week, one Tab stop, the narrow layouts) with its model and hook
- [x] `PatientBanner` `flags` (`PatientFlags.tsx`): typed alerts by `kind` and `severity`, «+N»
      when folded
- [x] `internal/search.ts` (`searchWords`, `hasWords`): the selects, `Combobox`, `TreeSelect`,
      `ColumnFilter`, `CommandPalette` and `Highlight` match each word in any order
- [x] `Tree` / `TreeSelect`: a flat list of rows drawn by window above 100 (`tree-window.*`)
- [x] Their texts in `i18n/en.ts` and `i18n/es.ts` (`dataTable`, `filterBar`, `lineChart`,
      `sparkline`, `eventCalendar`, `patientBanner`); specs with the Spanish texts kept
      (`inChile()`), the English ones in `i18n/english.spec.tsx` and the catalog's specs
- [x] Catalog examples in English (`/ui/data`, `/ui/clinical`, `/ui/pickers`, `/ui/content`), lib
      README rows, `ui-core` skill rows; gate; browser

## Decisions

- The formats follow the locale of the page (`useLocale()`, `byLocale`): the numbers of a chart,
  the dates and the first day of the week of `EventCalendar`, the list of the flags that do not
  fit · this kit is not of one country
- The name of a week says the month of its first day where the locale writes the month before the
  day («Week of December 6 to December 12, 2026»; Spanish keeps «Semana del 7 al 13 de diciembre
  de 2026») · a day alone before «to» reads as of no month in English
- `canMove` of the calendar model takes its limits and its locale in one object · five
  parameters at most, as the lint of this repo asks
- `PatientBanner` stays general (`documentNumber`, `formatDocument`); its flags came as they are

## Verification

- Gate: `pnpm lint` 0 errors, 0 warnings; `pnpm stylelint` clean; `pnpm format`; `tsc --noEmit`
  clean; `pnpm test:dev --coverage --run` → 251 files, 3,684 tests passed (98.5 % statements,
  95.7 % branches); `pnpm build:dev` built.
- Manual: Edge (playwright-core) on the 13 sections of `/ui`, 1366 px light and 390 px dark, in
  English and in Spanish: no console error, no horizontal overflow. `/ui/data` has the checkbox
  «Select all» and the button «Columns» (es: «Seleccionar todo», «Columnas»); `/ui/clinical` the
  list «Clinical alerts», «Today» and «Week» (es: «Alertas clínicas», «Hoy», «Semana»).

## Not included / assumptions

- No «select all results» across pages: the selection of a `DataTable` is of the row ids it is
  given.
- A long `Tree` assumes two heights of row; a `renderLabel` that draws taller ones makes its
  scroll bar approximate.
- The interactions of the new components (a drag in the calendar's week, the drawer of the
  filters, the column menu) were exercised by their specs, not by hand in the browser.
