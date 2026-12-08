---
status: done # planned | in-progress | done | dropped
---

# Move the rows of a Repeater up and down

## Goal

`Repeater` gets an opt-in `reorderable`: each row has «Move up» / «Move down» buttons named by the
row («Move up Contact 2»), disabled at the ends, with no drag-and-drop. After a move the focus stays on
the same button of the moved row (the other one when it reached an end), a polite status says the
new place, and `onChange` gets the items in their new order.

## Plan

- [x] Spec first: buttons and names, disabled at the ends, `onChange` order, focus after a move
      and at an end, the announcement, `labels`, nothing without `reorderable`
- [x] `repeater.hook.ts` (`move`) and `Repeater.tsx` (buttons, status); `moveUp`, `moveDown` and
      `moved` in `i18n/en.ts` and `i18n/es.ts`
- [x] Integration: lib README row, `ui-core` skill row, catalog example with its spec
- [x] Gate and browser check

## Decisions

- Buttons only, no dragging · a keyboard and a screen reader reach them as they are; dragging would
  need its own keyboard model and a dependency or a lot of code
- «Move up» / «Move down» are icon buttons (`arrow-up` / `arrow-down`) beside «Remove», named with
  the row («Move up Contact 2») and `disabled` at the ends · the same pattern as «Quitar»
- The announcement says the row's name before the move and its new place: «Contact 2 moved to place 1
  of 3» (`labels.moved(label, position, total)`) · the names follow the place, so after the move
  «Contact 2» no longer exists; the old name is the one the person just heard
- The status is a `VisuallyHidden role='status'` rendered only when `reorderable`, always present
  then · a live region must exist before its text changes
- The focus goes, after the rows are drawn again, to the `data-move` button of the moved row found
  by its key (the other direction when it reached an end) · React may move the focused node and blur
  it; the existing focus effect of the hook already handles add / remove the same way
- No `moveUp` / `moveDown` in `RepeaterRowContext` · nobody needs them yet (YAGNI)

## Verification

- `vitest run` of `repeater` and the catalog's `flows.section.spec.tsx` (its new «moves a contact
  up and says its new place») passed.
- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,268 tests passed (98.61 % statements, 95.99 % branches).
- Browser: `/ui/flows` in Edge (port 3011), light and dark: Enter on «Move up Contact 2» puts «Liam
  Smith» first, the focus on «Move down Contact 1» and the status «Contact 2 moved to place 1 of 2»;
  no console error or warning.

## Not included / assumptions

- No drag-and-drop, no move by more than one place, no move from the row's template.
- Two moves that produce the same sentence in a row are not announced twice (a live region speaks
  a change of text).
