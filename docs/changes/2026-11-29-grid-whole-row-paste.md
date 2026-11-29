---
status: done # planned | in-progress | done | dropped
---

# A whole row pasted in the grid goes to its columns; the read-only cell says so with its pointer

## Goal

Two things a person using `EditableGrid` met.

- A row copied whole (its number and Ctrl+C, or «Copiar fila» of the menu) and pasted with a cell of
  another column active came out shifted: a block is pasted from the active cell, so the first value
  of the row went to that column and the last ones, with no column left, were lost.
- Nothing told the lookup cell (the read-only column that describes another one) from a cell to
  type in: the pointer was the same over both.

## Plan

- [x] Spec first, failing: a block as wide as the grid pasted at a cell of another column
- [x] `grid-edits.ts`, `pasteBlock`: a block as wide as the grid starts at the first column
- [x] `EditableGrid.module.css`: `cursor: not-allowed` over the lookup cell
- [x] The doc of `EditableGrid`

## Decisions

- By the width of the block, not by remembering what was copied · a block with every column of the
  grid fits one way only, whoever copied it: a row of this grid, of another one, or the same columns
  of a spreadsheet. A flag kept at the copy would miss the last two and go stale
- Only a block exactly as wide as the grid · a narrower one is pasted from the cell, as a
  spreadsheet does; a wider one does not name the columns of the grid, and keeps what it did (its
  last cells are left out)
- It overwrites the row, it does not insert one · as a spreadsheet does, and as the grid did
- `not-allowed`, on the lookup cell whole (its text, its badge, its spinner) · it holds no control,
  so no pointer of another is covered

## Verification

- The three new specs pass, and the ones there were pass untouched, the one of a block wider than
  the grid among them. Without the fix the two of whole rows fail: the first value of a row goes
  to the column of the cell.
- Gate: `pnpm lint` 0 errors (3 warnings, none in these files), `pnpm stylelint` clean,
  `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 200 files, 2,873
  tests passed (2,870 before).
- Edge on the catalog (`vite` dev server, the page of the grid), no console errors: a row of five
  cells typed, copied by its number and pasted with the third cell of another row active comes out
  the same in its five columns; a block of two cells pasted in the second cell goes to the second
  and the third; the pointer is `not-allowed` at the four corners and the middle of the lookup
  cell, and `text` over a cell to type in.

## Not included / assumptions

- Rows that cannot be edited: the grid has none.
