---
status: done
---

# The Done checklist always loaded, plain wording in the AI layer

## Goal

`AGENTS.md` is read on every task, so it carries what decides one (the commands, the rules lint
cannot check, the checklist of a finished change) and nothing an agent finds in the code. The
checklist used to sit in a file read on demand. A project created from the template also starts
without the template's change records, as `docs/changes/README.md` already claimed.

## Plan

- [x] `AGENTS.md`: a two-line header (the catalogue, when to read `ways-of-working`); Stack
      without versions; Commands keeps the working loop; **How to work** becomes **Done**
- [x] `ways-of-working`: §3 points at `AGENTS.md` → Done; §4 drops "loop until green"
- [x] `CLAUDE.md`: the maintainer note in a block HTML comment (not loaded into context);
      `GEMINI.md` keeps it as text; `.ai/README.md` without "How each tool gets here"
- [x] `INIT.ps1` removes `docs/changes/*.md` except the README, journaled (`-Rollback` restores
      them, `-DryRun` only announces it)

## What left a file, and where it is

| Text                                                           | Now                                                      |
| -------------------------------------------------------------- | -------------------------------------------------------- |
| "These are the canonical, tool-agnostic instructions…"         | derivable: `CLAUDE.md` and `GEMINI.md` are one import    |
| Versions in Stack; "Node ≥ 24, pnpm ≥ 12"                      | derivable: `package.json` (dependencies, `engines`)      |
| `pnpm perf:lighthouse`, `pnpm gen:icons` in Commands           | moved: `README.md` → Executing                           |
| Layout: bootstrap, `env/`                                      | `src/main.tsx`; Rules → Config links `env/README.md`     |
| Rules → Filters stay: the URL, `LoadingOverlay`, what to avoid | duplicate: `app-libs` → A page with filters              |
| **How to work**                                                | the header (when to read it) and **Done**                |
| `ways-of-working` §3: gate, it runs, fix at the cause, record  | moved: `AGENTS.md` → Done                                |
| §3 "Tests written with the code"                               | duplicate: Rules → Tests                                 |
| `.ai/README.md` → How each tool gets here                      | derivable; the Copilot pointers stay in its editing rule |
| `CLAUDE.md` "Skills are catalogued in…"                        | duplicate: the `AGENTS.md` header                        |
| `docs/changes/README.md` "A project… starts its own history"   | INIT does it, so the project never sees those records    |

## Decisions

- The checklist goes in `AGENTS.md`, where it costs 75 words · verifying a change is what an
  agent most needs in front of it, and it applies to small changes that never open
  `ways-of-working` · keeping it on demand to save those words
- No marker for template-only text · the layer has none besides the sentence removed here ·
  a generic strip step in INIT with nothing to strip

## Verification

- Gate: `pnpm lint && pnpm stylelint && pnpm exec tsc --noEmit && pnpm build:dev && pnpm test:dev --coverage --run`
  → lint clean, stylelint clean, tsc clean, build ok, 255 files / 3722 tests passed, coverage
  98.5 % statements.
- Manual: INIT in a scratch copy with answers on stdin. `-DryRun -KeepScripts` announced "47
  registros" and left `git status` empty; the real run with `-KeepScripts` left only
  `docs/changes/README.md`; `-Rollback` restored the 47 and `git status` was empty again; the
  final run deleted the records and both INIT scripts. No screen changed, so nothing to open in
  a browser.
- Every relative link and anchor of the layer resolves (46), every `pnpm <script>` named exists,
  the catalogue matches `.ai/skills` and the `.github/instructions` pointers; `prettier --check`
  clean.

## Not included / assumptions

- No rule was dropped: each sentence above was moved, was a duplicate or is in the code.
- Always loaded in Claude Code (`AGENTS.md` + `CLAUDE.md`): 790 → 720 words; read on demand,
  `.ai/README.md` 199 → 168 and `ways-of-working` 428 → 357.
- The `ui-core` skill (2,549 words, read for every screen) is untouched; its Tests section could
  become a file of its own.
