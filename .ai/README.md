# `.ai/` — skills

On-demand guidance. [`AGENTS.md`](../AGENTS.md) is always loaded and holds the rules; these files
carry the detail and are read only when the task needs it. This file is the only catalogue.

| Skill                                          | Read it when                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------ |
| [`ways-of-working`](skills/ways-of-working.md) | Before a change that is not trivial, or when unsure whether to ask |
| [`structure-state`](skills/structure-state.md) | Creating components, pages, layouts, stores or styles              |
| [`app-libs`](skills/app-libs.md)               | Using IoC, feature flags or routes                                 |
| [`ui-core`](skills/ui-core.md)                 | Building or changing any screen, or the UI kit itself              |
| [`testing`](skills/testing.md)                 | Writing or fixing tests                                            |

Editing rule: each fact lives in one place. Library APIs live in `src/libs/*/README.md`, env
details in `env/README.md`, and code shapes in `.vscode/__templates__/`. Link to them instead of
copying. Don't restate anything ESLint/Prettier/Stylelint enforce: their one list is
[`AGENTS.md`](../AGENTS.md) → Rules → Style is tooling-owned. When adding a skill, add a row here
and a `.github/instructions/<skill>.instructions.md` pointer: GitHub Copilot loads
those by `applyTo`.
