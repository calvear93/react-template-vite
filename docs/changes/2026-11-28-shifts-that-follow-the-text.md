---
status: done # planned | in-progress | done | dropped
---

# What is placed from where the text starts, is shifted that way too

## Goal

Six places of ui-core put a thing with a logical position (`inset-inline-start`, `inset-inline-end`)
and then moved it with a physical shift (`translate`, `translateX`, a slide, a shadow). In a text
written to the right the two agree; in one written to the left the position turns and the shift
does not. A review of a project that uses these components found the first; the rest are the same
defect:

- the marks of a `Slider` were a whole mark away from their point of the track;
- the knob of a checked `Switch` left its track;
- the mark of an `Indicator` was centered inside what it wraps, not on its corner;
- the title of the `AppShell` bar was not at the center of the bar;
- the panel of the `AppShell` on a narrow screen waited inside the page (hidden) and came in from
  the far side, its shadow falling out of the page;
- a `Drawer` came in from the side opposite to the one it rests at, its shadow falling out of the
  page.

## Plan

- [x] Measure each of the six in Edge, in a text written to the right and to the left, before
      touching them
- [x] `Slider`, `AppShell` (title): the shift that centers is a custom property, `-50%`, and `50%`
      under `:dir(rtl)`
- [x] `Switch`, `Indicator`: the shift is multiplied by a sign, `1`, and `-1` under `:dir(rtl)`
- [x] `AppShell` (panel), `Drawer`: where the panel waits and the shadow it casts turn under
      `:dir(rtl)`
- [x] Measure again: the same numbers to the right, the mirrored ones to the left

## Decisions

- A custom property changed once under `:dir(rtl)` · the rules that cancel a shift (the marks at
  the ends of a slider, the open panel, the narrow screen) keep winning whatever their order, as
  `--ui-slider-toward` already does · a `:dir(rtl)` rule with the shift itself, which would have to
  come before each of those
- The `side` of a `Drawer` keeps following the text (`right` is the end of the line) · its position
  was already logical, so only the slide and the shadow were wrong · making the position physical,
  which would change where a drawer opens in a page written to the left
- The travel of `Progress` and the shimmer of `Skeleton` stay as they are · they are a way of
  moving, not a position: nothing ends up in the wrong place

## Verification

- No spec can see this: they run without a layout engine. Measured in Edge on the catalog (`vite`
  dev server), with `dir` set on `<html>`:

    | What                                              | To the right, before and after | To the left, before             | To the left, after               |
    | ------------------------------------------------- | ------------------------------ | ------------------------------- | -------------------------------- |
    | Slider: center of a middle mark against its point | 0 px                           | 7 px off (its width)            | 0 px                             |
    | Switch: knob inside a track of 38 px              | 20 to 36                       | 38 to 54 (outside)              | 2 to 18                          |
    | Indicator: center of the mark against the corner  | 0 px                           | 9 to 20 px off                  | 0 px                             |
    | AppShell: center of the title against the bar's   | 0 px                           | 68 px off (its width)           | 0 px                             |
    | AppShell panel at 700 px, closed                  | -280 to 0                      | 140 to 420 (inside, hidden)     | 700 to 980                       |
    | AppShell panel at 700 px, open: shadow            | 2 px (into the page)           | 2 px (out of the page)          | -2 px (into the page)            |
    | Drawer `right`: comes from, shadow                | the right, -2 px               | the right (it rests left), -2px | the left (it rests left), 2 px   |
    | Drawer `left`: comes from, shadow                 | the left, 2 px                 | the left (it rests right), 2 px | the right (it rests right), -2px |

- The closed panel waiting past the edge adds no sideways scroll (`scrollWidth` equals
  `clientWidth` at 700 px, both ways).
- Gate: `pnpm lint` 0 errors, `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built,
  `pnpm test:dev --coverage --run` → 197 files, 2,780 tests passed. No console errors on the pages
  measured.

## Not included / assumptions

- The kit still does not claim to support languages written from right to left as a whole: this
  closes one kind of defect, a logical position with a physical shift.
- The clock of `TimePicker` is physical on both sides (`left` / `top` and its `translate`), so it
  needed nothing.
