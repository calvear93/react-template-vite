---
status: done # planned | in-progress | done | dropped
---

# Loaders, side bar and dialogs that move without the main thread

## Goal

Every animation of the kit was measured in Edge. Most were fine; four were not. Three loaders
(`drops`, the one of areas by default, `orbits` and `squircle`) were painted by the page at every
frame, so they froze while the page was busy, which is when a loader is in sight. Folding the side
bar laid the whole page out at every frame. The glass of a dialog did not blur the page. Bars of
progress were laid out at each step.

## Plan

- [x] Specs: the ids of `drops`, when the shell moves, the share of the bars, the guard of keyframes
- [x] `LoaderMark`: `drops`, `orbits` and `squircle` on transforms alone
- [x] `AppShell`: the page takes its new width at once and slides
- [x] `Modal`: the veil is a layer of its own
- [x] `Progress` and `SectionNav`: the fill is moved, not widened
- [x] The README and the skill of the kit

## Decisions

- The light of `orbits` and `squircle` is a conic gradient that turns under a still mask, so it
  has a tail that fades · a dash with round ends along the line, which only the page can draw
- `drops` are boxes in a still wrapper that blurs them and hardens the result · the same filter
  on SVG circles, painted again at every frame
- The page is laid out once and slides after the edge of the side bar · a column of the grid that
  grows. Its text finds its new lines at the start, not little by little
- The side bar still animates its own width, the one exception of the guard · a clip, which cuts
  its shadow and its round corners
- It starts from the width it had when pressed, so a way back half way does not jump; and it moves
  only when the button is pressed, never as the page opens or the window is resized
- The veil is `::before` of the dialog, and the panel fades by itself · the blur on the dialog,
  which isolates the panel: its glass saw the dialog and not the page
- Left as they were, since they measured well: `core`, `lens`, `ripple`, `spokes`, `Skeleton`,
  `NavigationProgress`, the tooltip, the menus, `Switch` and the thumb of `SegmentedControl`

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built;
  `pnpm test:dev --coverage --run` in two shards → 1,892 + 1,944 = 3,836 tests passed. With a
  stylesheet that animates `width`, `motion.spec.ts` fails.
- Edge at 166 Hz, work of the main thread (style, layout, paint):

    |                                            | Before        | After        |
    | ------------------------------------------ | ------------- | ------------ |
    | `drops`, `orbits`, `squircle`, in a second | 52, 90, 58 ms | 0, 1, 0 ms   |
    | Fold / unfold, `/ui/navigation`            | 450 / 565 ms  | 238 / 241 ms |
    | Fold / unfold, `/ui/grid`                  | 290 / 333 ms  | 237 / 246 ms |
    | Fold / unfold, `/ui/data`                  | 524 / 574 ms  | 301 / 290 ms |
    | Longest single step of a fold              | 28.6 ms       | 13.9 ms      |

    A fold draws 43 to 51 frames, which were 18 to 28. After the first, each layout touches 8
    objects of more than 1,000 and takes 0.4 ms; what is left is mostly paint.

- With the page blocked for 0.9 s the seven loaders go on (65 to 75 different pictures); a dash
  along a line, as before, gives none.
- The seven at 16 to 96 px in light, dark and forced colors, on a button, as the ring of a logo, and three
  times slower with less motion.
- Side bar at every frame: 8 px between it and the page all the way, both ways, turned back half
  way and right to left; still when the page opens folded and when the window is resized.
- Dialogs over stripes, light and dark: the panel blurs them, also on its way in. The secondary
  text keeps 5.9:1 in light and 7.6:1 in dark at the worst point. They close with Escape and with
  the veil; two, one over the other, close one by one.
- `Progress` at 0, 1, 50 and 100 %, both directions. No console errors.
- Seen in the pictures and fixed: without its veil, the dialog showed the white of the browser and
  hid the page.

## Not included / assumptions

- The longest step of a fold is the one layout of the page: it depends on what the page holds.
- Not checked: Safari, Firefox, a real phone.
