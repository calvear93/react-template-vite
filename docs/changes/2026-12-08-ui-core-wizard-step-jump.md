---
status: done # planned | in-progress | done | dropped
---

# Jump to a step of a Wizard from its Stepper

## Goal

`Wizard` gets an opt-in `allowStepJump`: the steps of its Stepper become buttons for the steps the
person can go to (every step before the current one; after it, only those already reached), and
pressing one goes there with the focus on the step's heading, as «Back» and «Next» do. A jump
forward never skips the `onNext` of a step. `Stepper` gets what it needs for that, keeping its API.

## Plan

- [x] Spec first: `Stepper` (a step with `onSelect` is a button; the current one never), `Wizard`
      (no buttons by default, back to any step, forward only to a reached one, the checks run on
      the way, a check that says no stops there, focus on the heading)
- [x] `Stepper.tsx` + CSS, `wizard.hook.ts` (`goTo`, the furthest step reached), `Wizard.tsx`
- [x] Integration: lib README rows, `ui-core` skill row, catalog example with its spec
- [x] Gate and browser check

## Decisions

- `Stepper` had no interactive steps; it gets an optional `Step.onSelect` · a step with it is a
  `<button type='button'>` wrapping its marker and text, except the current step and a `disabled`
  one; without it nothing changes (same DOM, same text, the existing specs untouched). A per-step
  callback over a `onStepSelect(index)` + `selectable` pair: one prop, and the caller decides which
  steps are reachable
- The button is laid out as the step (`flex-direction` / `gap` / `align-items: inherit`), above the
  connector line (`z-index: 1`) so its focus ring is whole; its title has a soft underline that
  darkens on hover · a reachable step ahead has no `done` state, so it needs its own cue
- Reachable = every step before the current one (going back is always allowed, even before a
  `defaultStep` / controlled `step` the person never saw) and, ahead, up to the furthest step
  reached · the furthest is tracked in the hook and adjusted during render when `current` passes it
  (also for a parent that sets `step`)
- A jump forward runs the `onNext` of every step from the current one up to the one before the
  target, in order, with the data of the whole form, and stops at the first that says no or throws
  (its error shown, on that step) · what was typed after reaching a step may no longer pass, and a
  later step may depend on what an earlier `onNext` computed (the catalog's review summary)
- The focus goes to the step heading through the existing effect on `current` · same as Next / Back
- While a check runs (`isPending`) a jump does nothing · as a second «Next» does

## Verification

- `vitest run` of `stepper`, `wizard` and the catalog's `flows.section.spec.tsx` (its new «goes
  back to a step from the Stepper of the request») passed.
- Gate: `pnpm lint` 0 errors (1 older warning, `Tabs.tsx` 153), `pnpm stylelint` clean,
  `pnpm format`, `tsc --noEmit` clean, `pnpm build:dev` built, `pnpm test:dev --coverage --run` →
  235 files, 3,268 tests passed (98.61 % statements, 95.99 % branches).
- Browser: `/ui/flows` in Edge (port 3011), light and dark: an email and «Next» go to «Expenses»; a
  click on the Stepper's «Worker» → the `H3` «Worker» has the focus; on «Expenses» → the `H3`
  «Expenses». No console error or warning.

## Not included / assumptions

- A step ahead that was reached is shown as pending (its state is still `done` only behind the
  current step), only its button tells it can be reached.
- No jump past the furthest step reached, even when every check on the way would pass.
