---
status: done # planned | in-progress | done | dropped
---

# Marking errors keeps the suggestions of a cell

## Goal

A page that checks the rows a moment after each change calls `markErrors` while the person already
types in the next cell. The grid took it as a change of several rows (a paste, a fill, an undo): it
cancelled the search under way or closed the list, so that cell never had suggestions.

## Decisions

- `markErrors` changes only the marks · it goes round `apply`, which is for the rows · a flag in
  `apply` for its one caller that has no rows to change
- A paste, a fill, an undo and `setRows` close the list as before

## Verification

- Specs first: both failed (`bulk` moved, the search was never asked), now pass
- Gate: eslint, prettier and tsc pass; 284 files and 3750 tests pass
