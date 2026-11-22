---
status: done # planned | in-progress | done | dropped
---

# The fixes the kit got in the work template since 17 November

## Goal

The kit of this template and the one of the work template (`ACHS.Scaffold.Web.React`) share their
code up to 17 November. The work one got fixes after that, and the bugs they fix are here too.
Each is ported by hand, with its specs: this kit has its own look and texts in several languages.

## Plan

- [x] Links underlined only when asked (work `67573fa`): `a` drops the browser's underline, which
      made the underlined-links preference change nothing; underlined under the pointer and with
      forced colors; a link in an Alert keeps its underline
- [x] A row of tabs never scrolls down by a pixel (the tabs part of work `b2282df`): the line under
      the list is an inset shadow (a border only with forced colors), the tab no longer reaches
      below it, a column of tabs does not scroll
- [x] A popup placed beside honors `maxHeight` (work `fca9708`)
- [x] No ES2023 array methods below the build floor (work `71564be`): `toSorted` / `toReversed` in
      the pager, the pagination window, the RUT check, the icon names and the catalog; the
      catalog's slow search uses a plain Promise instead of `Promise.withResolvers`
- [x] The mocks restore only the global they replaced (work `b6fb6da`)
- [x] Work `77c905b`: a Combobox takes no result of an older text with Enter or the arrows, and
      with `clearOnPick` its `required` is only said (`aria-required`); InputRut, InputAmount,
      DatePicker and TimePicker tell their form a wrong text (`useValidity`, the message in the
      active language), so the submit stops with why instead of sending an empty value; a
      FilterBar with `autoSubmit` waits for a filter half typed; the same toast asked again does
      not stack, the one on screen starts its time again; a modal gives the focus back to what
      opened the first one; a page past the last counts as the last
- [x] `package.json`: the `stylelint` and `format` globs quoted (work `aa2d09d`), so `sh` on macOS
      and Linux does not expand them one level deep

## Decisions

- Ported by hand, not cherry-picked · this kit has its own look, an i18n layer and no shared
  picker-field hook, so no patch applies whole · a merge of the work kit, which would bring its
  ACHS look
- The work fixes that are ACHS's own are left out: its look of tables, badges and fields
  (`b2282df`), the kit's naming (`71b142f`), INIT on Node (`ce63b01`), the msw comment (`1f9beca`)

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 136 files, 1,904 tests passed; coverage 99.74 % / 97.9 % /
  100 % / 99.93 %.
- Before the port, the 9 specs of `77c905b` failed here; after it, all pass.
- Edge on `pnpm start:dev` (`/ui`): no tab list scrolls down in light, dark and pure black; a link
  is plain until the underlined-links preference is on, then underlined; no console errors.

## Not included / assumptions

- The table head is a change of its own: `2026-11-22-table-head-band.md`.
