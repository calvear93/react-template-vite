---
status: done # planned | in-progress | done | dropped
---

# The measuring scripts never hang nor measure nothing

## Goal

A browser that went away left `perf:interaction` and `perf:lighthouse` waiting for ever, another browser on the same port could be
measured instead, and a wrong `--only` or `--runs` measured nothing and ended well.

## Plan

- [x] `cdp.lib.mjs`: a limit for each call and for the opening; a page that does not open is an error with its reason
- [x] `serve-dist.lib.mjs`: the system gives the port, read from the new profile; a browser that cannot start says why
- [x] `interaction.mjs`, `lighthouse.mjs`: wrong arguments end with an error before anything starts

- [x] `CHROME_PATH` that is not a file: an error, not another browser in its place

## Decisions

- A name unknown to `--only` is an error even next to one that exists · it would be missing from the result without a word

## Verification

- `pnpm lint`, `pnpm stylelint`, `pnpm exec tsc --noEmit`, `pnpm build:dev`: no errors
- `pnpm test:dev --coverage --run`: 304 files, 3,992 tests
- `perf:interaction` with its seven cases, all in budget; `--only=nonexistent`, `--runs=0` and a `CHROME_PATH` that does not exist end
  with an error

## Not included / assumptions

- `perf:lighthouse` was run only for its wrong arguments
