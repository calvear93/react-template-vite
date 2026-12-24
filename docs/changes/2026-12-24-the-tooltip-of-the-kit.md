---
status: done # planned | in-progress | done | dropped
---

# The tooltip of the kit instead of the native one

## Goal

A field that cuts what is chosen, or shows only its badges, said it whole in the `title` of the
browser: late, out of the style of the kit and not with the keyboard. The `Tooltip` says it now.

## Plan

- [x] `internal/hint`: `useLiveHint` (the hint is read when the pointer or the focus comes in),
      `isCut`, and the frame that keeps the layout
- [x] `SearchSelect`, `MultiSelect`, `Select`: compact always, else only when the text is cut
- [x] `AppShell` (fold), `Pagination` (steps), `EditableGrid` (lookup cell, trash of a row)

## Decisions

- `Tooltip` does not change: the hint is read by the control · a text read by the Tooltip: one
  more way to give its content for a need of the kit alone
- The hint is `describes={false}`: a reader already hears the whole text from the control
- A key that uses the control puts the hint away, and an open list keeps it away
- `className` goes to the element returned, so the page still places the control with it
- A `Select` with a `title` of its own keeps it, and has no other

## Verification

- Gate: `pnpm lint`, `pnpm stylelint`, `pnpm format` and `tsc --noEmit` clean;
  `pnpm test:dev --coverage --run` → 3,766 passed; `pnpm build:dev` built.
- Edge, every page of the catalogue at 1440 and 390: the controls measure the same as before. With
  the pointer and the focus, light and dark: the hint shows only when the text is cut or the field
  is compact, a list opened with the keyboard has none over it, no error in the console.

## Not included / assumptions

- `TreeSelect` (its hint is the whole path, which the field does not show), `DataTable`,
  `UserMenu`, `CopyButton`, `PasswordInput` and a `Button` with `iconOnly` keep the native one.
