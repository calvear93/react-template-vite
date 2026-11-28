---
status: done # planned | in-progress | done | dropped
---

# The kit stays quick with long lists and big trees

## Goal

Bring the performance pass of the kit's Work counterpart here: a list of thousands of options
(SearchSelect, MultiSelect, Combobox, CommandPalette) opened in seconds and a big Tree spent
~100 ms per arrow key; the number field built a formatter at every render and the navigation bar
re-rendered every 200 ms. Measured there (Edge, 4× CPU, 5,000 options): MultiSelect opens
2,888 → 120 ms, CommandPalette 5,224 → 384 ms, a Tree's ArrowDown 110–310 → 45–48 ms.

## Plan

- [x] `internal/listbox/`: above 100 options the list draws a window (`list-window.model.ts`,
      `use-list-window.hook.ts`), the active option and its group heading always in the page,
      `aria-posinset` / `aria-setsize`; an option is scrolled into sight only when out of it
- [x] `internal/popup/Popup.tsx`: measuring and following batched in an animation frame
- [x] `components/command-palette/`: its results memoised and windowed like the listbox
- [x] `components/tree/`: check states in one pass (`checkStates`), handlers delegated on the root,
      focus moved over an index of the visible rows, a memoised `TreeItem`
- [x] `components/number-input/number-input.model.ts`: one formatter per locale and decimals
- [x] `components/navigation-progress/`: the creep is a CSS `transform: scaleX`, no interval; it
      says no value while it runs (`data-state` running / done)
- [x] Specs first where behaviour changed (reachability of far options, a loading node keeps the
      focus, the bar's states); README of the kit
- [x] Gate and browser

## Decisions

- The same code as the Work kit, with this kit's texts (`useTexts()`) and locale · the two kits
  share their shape; only texts and formats differ · a separate design for this one
- The formatter cache keys on the locale too · here the decimal separator follows the language
  of the page · a cache on decimals alone would show the first language's separator after a switch

## Verification

- Specs of the touched folders: 40 files, 458 tests passed; `tsc --noEmit` clean.
- Gate: `pnpm lint` 0 errors (3 older warnings: `Dialog.spec.tsx` 543/552, `Tabs.tsx` 153),
  `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 197 files, 2,775 tests passed (99.11 % statements).
- Edge on the catalog (port 3008): overlays, pickers and navigation render with no console error;
  Ctrl + K opens the palette, ↓ sets its active option, typing filters; ↓ moves the focus of the
  Tree to the next item.

## Not included / assumptions

- Fonts and the icon registry of the entry were measured in the Work kit and left as proposals.
