---
status: done # planned | in-progress | done | dropped
---

# Guided tutorials, menu shortcuts and «About»

## Goal

Every app says what it is and which release it runs, for whoever gives support; and one that wants
to can teach itself over its own pages and give its menu shortcuts, by declaring it in one file.

## Plan

- [x] Kit: the tour (`components/tour`), its window, `ShortcutsDialog`, `shortcuts` of `AppShell`, `about` of
      `SettingsDialog`, digits with Alt by their physical key, texts in English and Spanish
- [x] App: `app.help.ts`, «Help» in the layout, version and build date in «About»
- [x] `src/__tests__/tutorials.test.ts` checks the tutorials of the app
- [x] Specs, catalog, guides, gate, a real browser and a project just created

## Decisions

- «About» is the last category of the settings, always · one place to look for it, in any app
- Tutorials and shortcuts are off until declared, and «Help» is not there without them
- The engine (`tour.store.ts`, `tour.model.ts`) imports no React and takes the address and the navigation
  from the app · the kit knows no router · driver.js, Shepherd: outside a native `<dialog>` they are inert,
  and they do not wait for a page that loads
- Parts are named with `data-tour` · a class or a text changes without anybody thinking of the tutorials
- What a step explains cannot be pressed, and none may save: it runs on real data
- All of it is loaded on demand: nothing of it is in what the first paint waits for
- `useOnDemandWindow` comes out of the hook of the settings, which three windows share now

## Verification

- Gate: `pnpm lint`, `pnpm stylelint` and `tsc --noEmit` clean; `pnpm test:dev --coverage --run` → 3,931
  passed; `pnpm build:dev` built, the tour in the chunk loaded on demand
- A project just created with `INIT.ps1`: its gate passes, «About» is there and «Help» is not; with a
  `tutorials.json` and `help` declared, the tutorial crosses two pages, skips an optional part, goes into a
  dialog and out of it with the keyboard alone, and Alt + 2 and «?» work, in English and in Spanish; a part that
  is not in the code fails the spec
- Edge, the catalog: light, dark, more contrast, forced colors, reduced motion and 390 px, with no error in
  the console

## Not included / assumptions

- A tutorial is offered only from «Help», never by itself
- The progress is kept in the browser, per application
- The texts of a `tutorials.json` are in one language: the app gives another file for another one
