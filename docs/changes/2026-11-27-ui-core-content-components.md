---
status: done # planned | in-progress | done | dropped
---

# Kbd, LoadingOverlay, Spoiler and Splitter in the kit

## Goal

The work template's kit gained four pieces of content on 27 November: a key of the keyboard
(`Kbd`), a veil over an area that refreshes (`LoadingOverlay`), a long text shown up to a height
(`Spoiler`) and two panes the person resizes (`Splitter`). Ported by hand: this kit has its texts in
two languages and its formats follow the locale.

## Plan

- [x] `internal/use-hotkeys.hook.ts` (+ spec) as in the work kit: `Kbd` takes `isApplePlatform`
      from it
- [x] `components/{kbd,loading-overlay,spoiler,splitter}/` with their specs; English by default,
      a Spanish case with `inChile()` where a text or a format depends on the language
- [x] Their texts in `i18n/en.ts` and `i18n/es.ts` (`kbd`, `spoiler`, `splitter`)
- [x] The examples of the catalog's content section, with its spec
- [x] Barrel, lib README rows, `ui-core` skill row; gate

## Decisions

- `LoadingOverlay` has no texts of its own: without a `label` its `Spinner` says its own
  («Loading» / «Cargando») · one text for one thing · a `loadingOverlay` group repeating it
- The share of a `Splitter` is written with the locale of the page (`useLocale()`), its formatter
  made in the render · the language can change while it is on screen · a formatter made once at
  the top of the module, fixed to one locale

## Verification

- `vitest run` of the four folders and the hotkeys hook: 50 passed; their coverage 97.5 %
  statements, 96.1 % branches, 100 % functions.
- The catalog's content section: 18 passed with the four exported (checked with them exported
  for a moment; the barrel is the integration's).
- ESLint, Stylelint and Prettier clean on these files.
- Gate (every part integrated): `pnpm lint` 0 errors (3 warnings, all older: `Dialog.spec.tsx`
  543/552 and `Tabs.tsx` 153), `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 196 files, 2,757 tests passed (99.17 % statements).
- Browser: Edge on the catalog (`/ui/<section>`, port 3008), light and dark, 1280 and 390 px: the
  27 new examples render with no console error; the round steps of the calendars and the
  paginations measure 36 × 36.

## Not included / assumptions

- `i18n/english.spec.tsx` does not check these four yet.
