---
status: done # planned | in-progress | done | dropped
---

# The pieces of a form: actions, sections, lists, steps and loading areas

## Goal

The work template's kit gained, on 7 December, what holds a long form together: `CountdownButton`,
`AsyncSection`, `ActionBar`, `SectionNav`, `Repeater` and `Wizard`, and `FormDialog` moved to its
own folder with `isDirty` (asks before dropping changes) and `load` (its fields wait for their
data). Ported by hand into this bilingual kit.

## Plan

- [x] `components/{countdown-button,async-section,action-bar,section-nav,repeater,wizard,form-dialog}/`,
      `internal/{scroll-parent,two-digits}.ts`, `__mocks__/intersection-observer.mock.ts`, with
      their specs (Spanish texts kept with `inChile()`)
- [x] `FormDialog` out of `dialog/Dialog.tsx` (its tests move with it); the spec of `Dialog` keeps
      the tests of the dialog alone
- [x] Their texts in `i18n/en.ts` and `i18n/es.ts`: `actionBar.label`, `sectionNav.label` and
      `csvExportButton.label` too, the defaults the work kit wrote as Spanish props
- [x] Catalog section «Forms and flows» (`/ui/flows`) in English, with its spec
- [x] Barrel, lib README rows, `ui-core` skill rows; gate; browser

## Decisions

- `FormDialog` takes its «Cancel» / «Save» from the texts of `Dialog` (`dialog.cancel`,
  `dialog.submit`), as before the move · one text for one thing · a second pair in `formDialog`
- The catalog's examples ask for an email where the work kit asks for a RUT · this kit is not
  Chilean by default (`InputRut` stays, for apps of that country)

## Verification

- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,253 tests passed (98.61 % statements, 96 % branches).
- Browser: Edge on `/ui/flows` (port 3011), light and dark, 1280 and 390 px: the seven examples
  render, no console error or warning, no horizontal overflow.

## Not included / assumptions

- `i18n/english.spec.tsx` does not check these components yet: their own specs cover the Spanish
  texts, the catalog's specs the English ones.
