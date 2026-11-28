---
status: done # planned | in-progress | done | dropped
---

# CopyButton, Indicator, RingProgress and NavigationProgress from the work template

## Goal

The work template (`ACHS.Scaffold.Web.React`, up to `1cc3234`) added components this kit lacks.
This part ports four of them, the bar of a navigation in the app's layout and a fix of icon-only
buttons; each by hand, with its specs, on this kit's texts in several languages and its locale.

## Plan

- [x] `CopyButton` (copy, then «copied» / «failed» said in its name and a live region): its
      texts in `i18n/en.ts` and `es.ts` (`copyButton`)
- [x] `Indicator` (a dot or a count over an icon or an avatar): its figure in the current locale
- [x] `RingProgress` (a share as a ring, a KPI): its percentage in the current locale
- [x] `NavigationProgress` (a thin bar while a page or its data arrives): its name in the texts
      (`navigationProgress`); `AppLayout` mounts it with `useNavigation()`
- [x] `Button`: an icon-only button drops its block padding (a small one was 36 × 38)
- [x] Specs ported (Spanish ones run `inChile()`); examples in the catalog (`actions`, `shell`)
- [x] Barrel, lib README rows, `ui-core` skill rows; gate

## Decisions

- Texts in the language files, not in each component · the kit is bilingual: a component reads
  `useTexts()` and takes `labels` over it · the Spanish defaults of the work template
- Figures through `formatNumber(value, locale)` and a `byLocale` percent format · the kit writes in
  the locale of the person · the fixed `es-CL` of the work template

## Verification

- `pnpm test:dev --run` on the four components, the button, the layout and the `actions` / `shell`
  sections → 94 tests passed; ESLint, Stylelint and Prettier clean on these files; `tsc --noEmit`
  without errors in them.
- Gate (every part integrated): `pnpm lint` 0 errors (3 warnings, all older: `Dialog.spec.tsx`
  543/552 and `Tabs.tsx` 153), `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 196 files, 2,757 tests passed (99.17 % statements).
- Browser: Edge on the catalog (`/ui/<section>`, port 3008), light and dark, 1280 and 390 px: the
  27 new examples render with no console error; the round steps of the calendars and the
  paginations measure 36 × 36.

## Not included / assumptions

- The barrel, the README and the skill are written by the parent change (shared files).
