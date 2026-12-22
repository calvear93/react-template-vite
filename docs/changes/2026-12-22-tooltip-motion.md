---
status: done # planned | in-progress | done | dropped
---

# A tooltip with an arrow, that springs from it and glides to the next

## Goal

The hint of a control blinked in and out, and along a row of controls one went off as the next
came on. It now springs from its control, points at it with an arrow, and one single bubble seems
to follow the pointer. The model is the tooltip of a side bar the owner knows, made with Tippy.js.

## Plan

- [x] Specs: the hand over between two tooltips, `tooltip.motion.ts`, the arrow
- [x] `tooltip.motion.ts`: where a bubble comes from; the keyframes in `Tooltip.module.css`
- [x] `arrow`, on by default
- [x] The catalog and the README

## Decisions

- The way in and out of the model, faster: from half its size with a bounce in 0.2 s, back to
  half in 0.15 s without it, and 0.2 s to glide · its own 0.325 s and 0.275 s, which felt slow
  here · a soft 0.94 with no bounce, tried first and not what was asked for
- Its own curve, 6 % past its end · the spring of the kit, whose 4 % hardly shows on so small a
  thing
- `arrow` is on by default and drawn by the stylesheet, with no markup · it points at the middle
  of the control, and stops short of the corners when the edge of the window pushes the bubble
- With the arrow the bubble stands 10 px away, which was 6, as in the model
- Each tooltip keeps its own bubble; the new one starts where the last was, and that one is gone
  at once · one bubble shared by the page, which needs a host and loses the place in the dialog
- It glides only on the same side and within 320 px, while the last is still leaving, and with no
  bounce · farther, it would be seen flying across the page
- It glides by the edge that touches the control, not by its center · names of different widths
  beside a side bar swayed sideways
- The way out goes on top of the way in, which stays on the list of animations · closed half way,
  it jumped

## Verification

- Gate: `pnpm lint` and `pnpm stylelint` clean, `tsc --noEmit` clean, `pnpm build:dev` built;
  `pnpm test:dev --coverage --run` in two shards → 1,891 + 1,906 = 3,797 tests passed.
  `Tooltip.tsx`: 100 % statements, 97 % branches.
- Edge on the dev server, sampled at every frame: it comes in from 0.5 to 1.06 and settles at 1,
  leaves to 0.5, also when left half way in; a quick sweep of the folded side bar and the Tab key
  along it. Never more than one bubble in sight.
- The tip of the arrow is within 0.6 px of the middle of its control on the four sides (1.5 px
  with forced colors), in light, dark, forced colors and with less motion, and beside the side
  bar; at the edge of the window it stays inside the bubble. The tooltips of `PeriodTimeline` too.
  No console errors.
- Seen in the pictures and fixed: with forced colors the arrow had no line.

## Not included / assumptions

- The white surface of the model and its wait of 0.1 s: the bubble stays solid and dark, and waits
  0.3 s. The tooltips of the charts are another component.
- Not checked: Safari, Firefox; the tooltip of a row `EditableGrid` could not take, which the
  catalog does not show.
