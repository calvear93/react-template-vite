---
status: done # planned | in-progress | done | dropped
---

# EditableGrid: a pasted block's selection stops at the last column

## Goal

`pasteBlock` wrote a block's cells up to the last column but asked for a selection that ended where
the block would, past the grid when the block was wider than the columns left. The store clamped it
when applying it, so nothing showed; the work kit clamped it at its origin after a review raised it,
and this kit follows.

## Plan

- [x] Spec first in `grid-edits.spec.ts`: `createEdits` over a core that does not clamp, a block of
      four columns pasted from the second of three
- [x] `grid-edits.ts`: the focus column is `Math.min(last(), …)`, as the range written

## Decisions

- Clamped where it is asked for, not only where it is applied · the edit and its write agree on the
  last column

## Verification

- The spec fails before the change (focus col 4) and passes after it; the gate (see the commit)
