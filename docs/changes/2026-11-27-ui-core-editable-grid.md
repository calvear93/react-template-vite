---
status: done # planned | in-progress | done | dropped
---

# An editable grid in the kit

## Goal

A page that takes many rows at once (an order sheet, a load of codes) needs to type them or to
paste them from a spreadsheet. The kit gets `EditableGrid`, the component the work template added
on 26 November (`73956b5`), ported by hand: this kit has its own look and texts in two languages.

## Plan

- [x] The pieces it needs: the icons `arrow-down`, `arrow-down-to-line`, `eraser` and `scissors`;
      a `Popup` anchored to a point (`PopupAnchor`), with its spec; `usePanelDismiss`
      (`internal/use-panel-dismiss.hook.ts`), with its spec
- [x] `components/editable-grid/`: the store, the models, the hooks and the parts as they are in
      the work kit, with their specs
- [x] Its texts in `i18n/en.ts` and `i18n/es.ts` (group `editableGrid`); `gridTexts()` gives the
      grid each one with its count and its numbers written as the locale does
- [x] The grid in `i18n/english.spec.tsx`: named in English, and it follows a change of language
- [x] Its look next to the tables of this kit
- [x] The section «Editable grid» of the catalog, with its spec
- [x] Its row and its known limits in the lib README; its row and its testing note in
      `.ai/skills/ui-core.md`

## Decisions

- A text that counts is a pair, `CountedText` (`['Clear cell', 'Clear {count} cells']`), resolved
  by `gridTexts()` with `plural()` and `formatNumber()` · the texts of a language stay data, with
  no import and no `count === 1` · functions that take the count, as in the work kit, which would
  put the plural rule of a language in its texts
- `gridTexts()` gives the grid the texts in the shape its parts already call (`texts.add(count)`,
  `texts.cell(title, row)`) · every other file of the grid stays as in the work kit, so a later
  fix there ports as a patch · passing the locale to each part
- The ported specs read Spanish under `inChile()` · they keep the assertions of the work ones
  (only their sample data is renamed: an order, generic places), and the Spanish texts are the
  ones they assert; English is covered in `english.spec.tsx` and in the spec of the catalog
  section · translating 4,000 lines of specs
- `usePanelDismiss` comes alone · the menu of the grid needs it · porting the refactor of the work
  kit that moves every panel to it (`DropdownMenu`, `Combobox` and the pickers keep their own
  dismissal here)
- The look needed no change: the head, the lines and the selection read tokens this kit has, so
  they follow the accent, the dark theme, pure black and high contrast; the menu and the list of
  suggestions are glass, as every popup here
- The demo of the catalog is an order sheet with generic items, and its lookup column has a
  `width` · at 1280 px that column was 92 px wide with the widths of the work catalog

## Verification

- Gate: `pnpm lint` 0 errors (3 warnings, in `Dialog.spec.tsx` and `Tabs.tsx`, there before),
  `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 150 files, 2,087 tests passed (136 and 1,905 before);
  coverage 99.32 % / 96.79 % / 99.78 % / 99.84 %.
- Edge on `/ui/grid` (dev server), 1280 px, no console errors: the lookup of each code, a bundle
  and an unknown code; Enter to the row below and the inherited order; a block pasted with
  Ctrl+V; Shift and a click, Ctrl+C, Delete and Ctrl+Z; the menu of a right click and of
  Shift+F10 (its focus, Escape giving it back), «Duplicate row»; suggestions taken with Enter;
  rows marked wrong. The language changed to Spanish while the page was open: cells, count,
  button and menu in Spanish. Light, dark, pure black, high contrast and the pink accent drawn.
  At 390 px the page does not scroll sideways and the grid does.
- Edge on the production build (`vite preview`), 1440 px: 20,000 rows loaded, a key, a block of
  5,000 × 5 cells pasted and its undo with no task over 50 ms; a scroll through the 20,000 rows
  with no frame over 30 ms; 24 rows in the page at the start.
- The spinner with reduced motion (its own commit): its turn takes 0.8 s, and 2.4 s with
  `data-motion='reduce'`, in Edge on `/ui/actions`.

## Not included / assumptions

- The fill handle with a drag, the autoscroll of a selection, a touch screen and a screen reader
  were not exercised in the browser: their specs cover the first two.
- Not checked in Safari or Firefox, as the rest of the kit.
- The Spanish texts are those of the work kit; «Quitar {count} fila» and «Se quitará {count} fila
  con datos» are new, for a count of one the work kit wrote in plural.
