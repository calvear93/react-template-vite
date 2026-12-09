---
status: done # planned | in-progress | done | dropped
---

# Passwords, permissions, unsaved changes, print and eight fixes

## Goal

The rest of what the work template's kit gained on 8 December: `PasswordInput`, `PermissionGate`,
`useUnsavedChanges` with a route guard for a page, a page that prints as a document, and the
fixes of an audit. Ported by hand into this bilingual kit.

## Plan

- [x] `PasswordInput`: a toggle that shows what was typed («Show password», `aria-pressed`), a
      polite line while Caps Lock is on
- [x] `PermissionProvider can`, `PermissionGate` (`permission`, `anyOf`, `allOf`, `fallback`),
      `usePermission()`: they hide, the API enforces
- [x] `useUnsavedChanges(isDirty)` in the kit (the browser asks on close or reload;
      `confirmLeave()` asks with the question of `FormDialog`), and
      `useUnsavedChangesGuard(isDirty)` in `src/app/layouts/app/`, which holds a navigation to
      another page with the blocker of the router
- [x] Print: `styles/print.css` in the layer `ui.print` (white paper, no shell, no shadows, a
      table with its head on every sheet), `data-print='hide'` / `'only'`
- [x] Audit fixes: `Checkbox` keeps a caller's `aria-describedby`; Escape closes a `Tooltip`
      alone; «Escriba un número» in Spanish; `Stepper` compact by itself under 480 px of its
      container; `empty` in `ResourceSchedule` and `PeriodTimeline`, the card of a block with a
      tap (`HoverCard openOnTap`); `EditableGrid` `markErrors` indexes its rows once;
      `SignaturePad` draws only the curves a move settles; `internal/clamp.ts`
- [x] Texts in both languages (`passwordInput`, `input.clear`, `combobox.clear`,
      `fileUpload.uploading`, `fileMessages.size`); catalog examples in English («Print»,
      «PermissionGate», «PasswordInput», «useUnsavedChanges»); lib README, `ui-core` and
      `app-libs` skills; gate; browser

## Decisions

- The route guard lives beside the layout of the app (`src/app/layouts/app/`) · it is the one
  piece that knows the router, and the kit must not · a hook inside the kit that imports the
  router
- `tellNotLoaded` keeps taking the texts of the language as its argument · it already could be
  told what to say here; the work kit's `NOT_LOADED_MESSAGES` constant has no place in a kit
  without text constants
- The print styles use this kit's tokens as they are: no colour of a brand is forced on paper

## Verification

- Gate: `pnpm lint` 0 errors, 0 warnings; `pnpm stylelint` clean; `pnpm format`; `tsc --noEmit`
  clean; `pnpm test:dev --coverage --run` → 251 files, 3,684 tests passed (98.5 % statements,
  95.7 % branches); `pnpm build:dev` built.
- Manual: Edge (playwright-core) on the 13 sections of `/ui`, 1366 px light and 390 px dark, in
  English and in Spanish: no console error, no horizontal overflow. With the print media
  emulated on `/ui/data` the header of the shell is gone and the page is white.

## Not included / assumptions

- `useUnsavedChangesGuard` is wired in no page of the template: the catalog shows
  `useUnsavedChanges`, and the guard has its own spec with a router.
- A narrow `Stepper` shows no steps, so a `Wizard` with `allowStepJump` has no buttons to jump
  under 480 px: «Back» / «Next» remain.
- A sheet of paper was not printed: the print styles were checked with the emulated media only.
