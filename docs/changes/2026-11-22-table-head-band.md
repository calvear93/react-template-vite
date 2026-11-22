---
status: done # planned | in-progress | done | dropped
---

# A table head that stands out from its card

## Goal

The head of a table was `surface-2` (`#f0f0f3`) on a white card, about 1.1:1, and on the dark it
was darker than its card. It is now a grey band, as a Mac draws one, with a touch of the accent the
person chose: it stands out from its card in every theme and with every accent.

## Plan

- [x] `--ui-color-table-head`: light `color-mix(primary 6%, #e4e4e8)` (`tokens/primary.css`),
      dark `color-mix(control-checked 6%, #2e2e31)` and pure black `color-mix(control-checked 6%,
#262628)` (`themes/dark.css`)
- [x] `Table.module.css` `.header` takes it; the kit README lists it with the surfaces

## Decisions

- A neutral grey with 6% of the accent · the Mac look of the kit keeps its greys, and the band
  still follows the accent chosen · the tint of the brand the work template uses, which reads as a
  colored band here
- The dark band mixes the accent's light tint (`control-checked`) · the accent itself is too deep
  to show on the dark for graphite and green
- Targets: 1.3:1 or more from the card, the head's text at 7:1 or more

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 136 files, 1,904 tests passed; coverage 99.74 % / 97.9 % /
  100 % / 99.93 %.
- Edge on `/ui/navigation`, measured against the card: light 1.36–1.37:1 (default, green and
  graphite accents), its text at 12.3:1; dark 1.39:1, its text at 11.3:1; pure black 1.45:1, its
  text at 12.6:1.

## Not included / assumptions

- The high-contrast themes keep their strong line under the head.
