---
status: done # planned | in-progress | done | dropped
---

# The cards of a table ignore the width of a column

## Goal

An app that narrows a column of a `DataTable` in its CSS (`inline-size: 1%`) broke its card view: under
640 px the buttons that sort lay one over the other and the cell was a sliver of its card. The width of
a column is of the table; the cards now ignore it.

## Plan

- [x] `DataTable.module.css`, card view: `flex-basis: content` in a header, `min-inline-size: 100%` in a cell
- [x] Gate, and the catalog in a browser with a column narrowed

## Decisions

- Other properties than `inline-size` · the CSS of an app is outside the layers of the kit and wins over
  the same property · an `inline-size: auto` in the kit, which changes nothing
- No spec: jsdom has no layout · measured in a browser

## Verification

- Gate: lint, stylelint, tsc and `build:dev` pass; 284 files and 3746 tests pass, 98.5 % of statements
- Manual (Edge, `/ui/analyze`, 320, 390, 600 and 1280 px), two columns at `1%`: before, buttons overlapped and
  32 of 90 cells were narrower than their card; after, none. As it comes and at 1280 px, nothing changes
