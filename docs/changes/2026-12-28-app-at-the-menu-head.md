---
status: done # planned | in-progress | done | dropped
---

# The app at the head of its menu, and a search in the header

## Goal

The header said the name of the app at its center and never where the person is. The app goes to the head of the side bar, now as tall
as the window, and the header says the page and may hold a search.

## Plan

- [x] `AppShell`: `title`, `subtitle` and `logo` over the menu; `page` and `onSearch` in the header
- [x] `IconTile variant='soft'`, in the menu and in the settings
- [x] App: `app.identity.ts` (icon, color, area) for the menu and «About»; `search` in `app.help.ts`
- [x] README, skill and layout docs

## Decisions

- The search is a button that opens the `CommandPalette` · a field in the header: two places to type, and its list under a bar of glass
- The search is off until declared, as the rest of the help
- With it on, Ctrl + K is of the app also in the catalog, whose own search keeps its button · both listened, and both opened
- The side bar comes before the header in the page · the focus follows what is seen, and the app is now seen first
- The chosen category of the settings keeps its tile solid: a tint is not seen on the color of the app

## Verification

- `pnpm lint`, `pnpm stylelint`, `pnpm exec tsc --noEmit`, `pnpm build:dev`: no errors
- `pnpm test:dev --coverage --run`: 304 files, 4,006 tests
- `pnpm perf:interaction`: every case in budget, folding included
- Edge: light, dark, pure black, more contrast, forced colors, compact, large text, Spanish, folded, 1280, 940 and 390 px; by keyboard;
  with and without identity and search; nothing in the console

## Not included / assumptions

- `AppShell` no longer draws the name of the app in the header: on a phone it is in the menu panel
