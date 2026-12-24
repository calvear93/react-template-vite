---
status: done # planned | in-progress | done | dropped
---

# Toasts that move better and can be dragged away

## Goal

A toast appeared 8px away and faded, the others jumped when one closed, and only its button or its
time took it away. It now slides from its side with a subtle bounce, the others glide to their
place, the app chooses how it moves and how far from the edges, and it can be dragged away.

## Plan

- [x] `toast.motion.ts`: the values, the curve of the bounce, the way in and out, the glide of the
      others and the drag, without React
- [x] `toast()`: `motion` and `draggable`; `Toaster`: `motion` and `offset`
- [x] `configureToasts({ position, offset, motion })` for an app under `UiProvider`
- [x] An example in the catalogue to try every value

## Decisions

- The developer chooses, not the person: the person already has the reduced motion of the settings,
  which wins over whatever the app chose
- `bounce` is measured in the px it goes past its place (32 at most), not in a part of the way: from
  80px or from out of the screen, 0.25 looks the same
- The way out never bounces, and the one that leaves is out of the flow, so the others move at once
- It is dragged to its side only; the other one resists · either side: it would leave over the page
- Two or three clicks select its text, as an error is copied to report it; a drag selects nothing
- `offset` is of all the toasts: those of a corner share their place
- `configureToasts()`, callable from anywhere as `toast()` is · props of `UiProvider`: two ways

## Verification

- Gate: `pnpm lint`, `pnpm stylelint` and `tsc --noEmit` clean; `pnpm test:dev --coverage --run` →
  3,807 passed; `pnpm build:dev` built.
- Edge, the catalogue at 1440 light and 390 dark: the four animations in the four corners (a bounce
  of 0, 0.25 and 1 goes 0, 8 and 32px past its place); an offset of 0, 16 and 80px; dragged short,
  far, fast and to the other side, with the mouse and with touch; the others glide without a jump;
  Escape, the time that stops, its text selected; reduced motion; no error in the console.

## Not included / assumptions

- An action inside the toast, stacking them, and a bar with the time left.
- The default motion changes for every app; `animation: 'fade'` is the closest to the one before.
