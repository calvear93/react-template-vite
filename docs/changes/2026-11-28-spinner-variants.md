---
status: done # planned | in-progress | done | dropped
---

# Twelve drawings for the Spinner, in two tones

## Goal

The kit had one spinner, an arc of the color of the text on a grey track. It now has twelve
drawings to choose from, each in two tones of the app, and the one it draws by default is new:
`pulse`, a ring that beats while another grows inside it. The arc it had stays, as `ring`.

With it, the text of a `Loading` wears the color of the headings, and its arc goes a little slower.

## Plan

- [x] Specs: `Spinner.spec.tsx` (the default, each variant, each size, the tone),
      `spinner.variants.spec.ts`, a busy `Button`, the catalog
- [x] `components/spinner/spinner.variants.ts`: `SPINNER_VARIANTS` and `SPINNER_SIZES`, in the barrel
- [x] `Spinner`: `variant` (`pulse`), `size` (`sm`) and `tone` (`brand`); its drawing in an element
      of its own
- [x] `Spinner.module.css`: the twelve drawings
- [x] `Button`: busy, it draws the `Spinner` in the color of its text
- [x] `Loading.module.css`: the text in `--ui-color-heading`, the arc a turn in 1.7 s
- [x] The catalog: the twelve by name, at their three sizes, and the spinner in a busy button

## Decisions

- The twelve: `pulse`, `ring`, `dual`, `orbit`, `comet`, `dotted`, `ripple`, `dots`, `swap`,
  `bars`, `square`, `flip` · their shapes follow loaders of the CSS Loaders catalog
  (https://cssloaders.github.io — MIT, Copyright (c) 2021 CSS Loaders), written again on the tokens
  of the kit and credited in the stylesheet
- Two tones, never the accent alone · the base is `--ui-color-control-checked`, which keeps
  contrast on the surfaces of the kit; the accent is `--ui-color-accent`. With the base next to it
  the spinner is always seen
- `tone='current'` for a surface of a color · on a filled button the two tones would not show: both
  are the color of the text. The button asks for it
- The drawing in its own element, with its two pseudo-elements · three pieces, as the loaders of
  the catalog have; the element of the spinner also holds its label
- A spinner with no `data-variant` keeps the ring as it was · markup written by hand before the
  drawing had an element of its own would otherwise show nothing
- The button draws the `Spinner` instead of a ring of its own · one drawing to keep. Its label
  stays as it was hidden, transparent: it keeps the button's accessible name
- The text of a `Loading` in the color of the headings, weight 600; its arc a turn in 1.7 s, from
  1.4 s (5.1 s with less motion)

## Verification

- Specs: 23 new, all passing; they were written with the code.
- Gate: `pnpm lint` 0 errors (3 warnings, none in these files), `pnpm stylelint` clean,
  `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` → 200 files, 2,866
  tests passed (2,843 before).
- Edge on the catalog (`vite` dev server, the page of actions), no console errors:
    - the twelve variants drawn and moving, each at its pace, at 16, 24 and 40 px;
    - a busy filled button with its spinner white as its text, centered; an outlined one with the
      spinner in the color of its text; beside a text, the two tones (`rgb(65, 105, 225)` and
      `rgb(240, 178, 60)`);
    - the accessibility tree of Chromium names each busy button of the page by its label
      («Sending», «Save changes», «Export to Excel»);
    - a `Loading`: its text weight 600, its arc 1.7 s a turn; with `data-motion='reduce'` the pulse
      takes 3 s and that arc 5.1 s.

## Not included / assumptions

- At 16 px `comet` and `ripple` lose detail; they read well from 24 px.
