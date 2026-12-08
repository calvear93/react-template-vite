---
status: done # planned | in-progress | done | dropped
---

# Column filters, CSV, a legend and charts in the kit

## Goal

The work template's kit gained, on 7 December, what its dashboards and lists rebuilt by hand: the
filter of a column by its title (`ColumnFilter`, a `filter` of a `DataTable` column), CSV out and in
(`toCsv`, `parseCsv`, `CsvExportButton`, `ImportPreview`), a `Legend`, and `BarChart` /
`DonutChart` in SVG with a categorical palette. Ported by hand: this kit speaks two languages, its
formats follow the locale and it has no brands.

## Plan

- [x] `components/{column-filter,csv-export-button,import-preview,legend,chart}/`,
      `format/csv.ts`, `internal/counted.ts` with their specs; the specs of the work kit keep their
      Spanish texts with `inChile()`
- [x] Their texts in `i18n/en.ts` and `i18n/es.ts`; `dataTable.filterBy` for the card view
- [x] `--ui-chart-1 … -6` in `color.css` and `dark.css`
- [x] Catalog section «Data and charts» (`/ui/data`) in English, with its spec
- [x] Barrel, lib README rows and limits, `ui-core` skill rows; gate; browser

## Decisions

- One palette per theme, no order per accent: blue, orange, teal, magenta, purple, green · a series
  keeps its color whatever accent the person chose, and no accent can make two series alike · the
  work kit's hue per brand first (no brands here)
- Contrast (WCAG, card and page): light #2b6bdc 4.95, #c75f00 4.15, #00808a 4.71, #c2367f 5.09,
  #6e4fc4 5.87, #27933e 3.94 (white); dark #6ea2ff 6.7 / 7.44, #f39a45 7.71 / 8.55, #36c3cc
  7.97 / 8.84, #f27db8 6.81 / 7.55, #ad95ff 6.9 / 7.66, #57c072 7.44 / 8.26 (card #1c1c1e / page
  #111112); higher still on the high-contrast surfaces
- `toCsv` takes the separator and the decimal mark of the locale (`;` and `1,5` where the decimal
  mark is a comma, `,` and `1.5` elsewhere) · what a spreadsheet of that language opens as columns
  · the work kit's fixed `;`, right for Spanish only
- Counted texts (`'{count} row'`) are `CountedText` pairs said by `counted()` · the language decides
  the form and the locale the figure · a function per text in each language
- `BarChart` / `DonutChart` write their values with the locale of the page when no `formatValue`
  is given · a default bound to the locale of the module would not follow a change of language

## Verification

- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,253 tests passed (98.61 % statements, 96 % branches).
- Browser: Edge on `/ui/data` (port 3011), light and dark, 1280 and 390 px: no console error or
  warning, no horizontal overflow; the first series is #2b6bdc in light and #6ea2ff in dark, the
  four charts are images named by their labels.

## Not included / assumptions

- Lines, areas, scatter, time axes, zoom; Excel files (CSV only).
