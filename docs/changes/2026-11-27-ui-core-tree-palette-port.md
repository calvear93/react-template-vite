---
status: done # planned | in-progress | done | dropped
---

# Tree, TreeSelect, CommandPalette, HoverCard and several files, from the Work kit

## Goal

The kit gains what the Work template's ui-core added in its waves: the round step arrows of
Pagination, `Tree`, `TreeSelect` (with Escape from its tree), `CommandPalette` (Ctrl + K) on
`useHotkeys`, `HoverCard` and a `FileUpload` of several files, in this kit's own way: bilingual
texts and the formats of the active locale.

## Plan

- [x] Pagination: first / previous / next / last are the round outlined `Button` (sm); the numbers
      measure `--ui-size-control-sm`; spec for a disabled step with `href`
- [x] `Tree`, `TreeSelect`, `CommandPalette`, `HoverCard` from the Work kit; their texts in
      `i18n/en.ts` and `es.ts` (`tree`, `treeSelect`, `commandPalette`)
- [x] `FileUpload` with `multiple` (`FileUploadMultiple`, `file-upload.model.ts`); texts
      `fileUploadMultiple` and `fileUploadMultipleMessages`; the single file unchanged
- [x] Specs that read Spanish run `inChile()`
- [x] Catalog: `Tree` (navigation), `HoverCard` and `CommandPalette` (overlays), ICD-10 demo
      nodes in the fixture
- [x] Test fixes of the Work kit: a FormDialog waits to unlock after its error; the lazy sections
      and the grid's demo latency get a timeout in a busy run
- [x] Barrel, README rows, `ui-core` skill rows, the pickers page (TreeSelect, several files), gate

## Decisions

- **Counted texts are `CountedText` pairs** (`treeSelect.selected`, `fileUploadMultipleMessages.count`),
  filled with `plural` and `formatNumber` of the locale · the convention of this kit's other
  counted texts · the Work kit's functions, which wrote the number and the plural in one language
- **A file's size follows the locale** (`formatFileSize(bytes, locale?)` on `byLocale`) · as
  every format of this kit · the fixed locale of the Work kit
- **The demo tree is ICD-10 in English** · the catalog of this kit is English and its data generic
  · a Spanish CIE-10 copy

## Verification

- Specs of pagination, tree, tree-select, command-palette, hover-card, file-upload and dialog: 197
  passed; their coverage 98.8 % statements, 95.7 % branches, 100 % functions, 99.9 % lines.
- Catalog pages navigation, overlays and menus: 56 passed (checked with the barrel lines added for
  the run, then taken away).
- ESLint, Stylelint and Prettier clean on these files; `tsc --noEmit` without errors in them.
- Gate (every part integrated): `pnpm lint` 0 errors (3 warnings, all older: `Dialog.spec.tsx`
  543/552 and `Tabs.tsx` 153), `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 196 files, 2,757 tests passed (99.17 % statements).
- Browser: Edge on the catalog (`/ui/<section>`, port 3008), light and dark, 1280 and 390 px: the
  27 new examples render with no console error; the round steps of the calendars and the
  paginations measure 36 × 36.

## Not included / assumptions

- The AppRouter test of this kit has no «loading» assertion: that fix of the Work kit does not
  apply.
