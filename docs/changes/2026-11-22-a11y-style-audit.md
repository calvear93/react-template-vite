---
status: done # planned | in-progress | done | dropped
---

# A style and accessibility audit of the kit, with axe and the checks it cannot make

## Goal

The same pass the work template got the same day: the kit measured in the browser with axe-core
(WCAG 2.2 AA) and with the checks axe does not make, in every theme of this kit and with its accents,
and what fails fixed.

## Plan

- [x] Audit `/ui` (9 sections) and the app pages in Edge: light, dark, pure black, more contrast
      (light and dark), the green and graphite accents, at 1280 and 390 px. axe (`wcag2a`,
      `wcag2aa`, `wcag21aa`, `wcag22aa`), the border of a text control against the surface around
      it, 24 px targets, focus visible and not hidden, text spacing (1.4.12), reflow at 320 px,
      forced colors; a static pass over the CSS
- [x] `Button` while loading: its label turned transparent instead of hidden, so the button keeps
      its name (WCAG 4.1.2, axe `button-name`); in forced colors too (`forced-color-adjust: none`)
- [x] `UserMenu`: named by the text it shows (WCAG 2.5.3), as in the work template; its menu keeps
      «Menu of …»
- [x] `Breadcrumb`: its links reach 24 px (2.5.8), they measured 23.5

## Decisions

- A transparent label, not a hidden one · a label with no box of its own (`display: contents`)
  takes no opacity, and `visibility: hidden` drops its text from the button's name · an
  `aria-label` while loading, which would need the text of children that are nodes
- The two translucent literals of the static pass stay (the glass highlight of a button, the inner
  edge of the settings window) · they are decoration of this kit's look, not a color a rule depends on

## Verification

- Audit (axe 4.14.1 from a temporary folder, Edge): 11 routes × 7 modes × 2 widths. First run: 56
  targets of 23.5 px (breadcrumb), 14 × axe `button-name` (the loading button), 7 × axe
  `label-content-name-mismatch` (user menu). After the fixes: 0 findings. The text controls already
  had 3:1 at rest. Forced colors: the icon buttons inside other controls keep no border of their
  own, as in the work template (their icon and focus ring show).
- Static pass: 0 literal `z-index`, 0 unused classes, every sheet in its layer, 1 `!important`
  (`[hidden]`).
- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 1,905 tests passed; coverage 99.74 % / 97.9 % / 100 % /
  99.93 %.

## Not included / assumptions

- A real screen reader and Safari / Firefox.
