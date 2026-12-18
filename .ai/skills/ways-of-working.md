# Ways of working

How to deliver changes on top of [`AGENTS.md`](../../AGENTS.md) with as little back-and-forth as
possible, even for a non-technical requester.

## 1. Act, don't ask

- Make every technical decision yourself, following `AGENTS.md`, the skills and the existing
  code (its reference implementation: `AGENTS.md` → Layout).
- Ask only when the answer changes **what gets built** (a product or intent choice) and you can't
  infer it. Use 1–3 short questions, batched, each with a recommended option.
- Otherwise pick the sensible default, state it as an assumption in the close-out, and go on.

## 2. Right-size the change

The first tier that matches wins:

- **Non-trivial**, if any of these hold:
    - it changes a contract (route, store shape, env key, dependency);
    - it touches more than one page, shared components or `src/libs/**`;
    - it has a design choice with a real alternative;
    - it rests on an assumption about intent;
    - it won't finish this session.

    Write a [change record](../../docs/changes/README.md) first (`status: planned`), share the plan
    in plain words, build, pass the DoD, then close the record.

- **Small:** behavior changes inside one page or component. State a 2–4 bullet plan in chat,
  build, pass the DoD.
- **Trivial:** no behavior change (typo, comment, rename, patch bump). Do it, pass the gate.

When unsure between small and non-trivial, write the record (~20 lines).

## 3. Definition of Done

The checklist is [`AGENTS.md`](../../AGENTS.md) → Done. It holds for every change, the small
ones too.

## 4. Own your failures

If the gate fails, find the root cause, fix it and re-run the gate; what never counts as a fix
is in `AGENTS.md` → Done. If you are truly stuck, explain what blocks you and the options, in
plain language.

## 5. Close out

Close in the user's language and lead with what changed for them:

```
✅ What you can do now: <one sentence>
▶️ How to try it: <command / URL / what to click>
⚠️ Not included / I assumed: <limits + assumptions>
```

File lists and test counts come last, and only if useful. For a non-trivial change add
`📝 Record: docs/changes/<file>.md`.
