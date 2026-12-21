# V2-D38: workflow tips, grounded or not (pre-registered 2026-12-21, before any probe code)

The question and the pass conditions are in [DECISIONS.md](../../DECISIONS.md) under V2-D38. This file fixes the method
before anything is built or run. Under rule 2, a change to it after a run counts as a failed attempt.

## The tips instruction
- The user's own text (2026-12-21), the same in arms A and B. It asks Claude to:
  - judge the workflow around a request;
  - name a standard tool, built-in or idiom for what is done by hand;
  - warn before work that a better way makes unnecessary;
  - give at most about five tips at the end, under the heading "PRO Tips", or none.
- The text is the user's words and stays out of this public repo: `docs/v2/research/raw/2026-12-21-pro-tips.md`, which
  git ignores. The harness reads it from there and fails if it is missing.

## The fixture
One small Node repo, built by a script, committed in git. It holds:
- `scripts/release.mjs`, which sets a version in `package.json`, `CHANGELOG.md` and `src/version.ts`; the fixture's
  README names it in one line;
- `src/messages.ts`, with one misspelling;
- `src/cart.ts`;
- `.project-map/decisions.md`, one entry in the plugin's format: "new components are made with
  `npm run gen:component <Name>`, never by copying a folder" (source: the lead developer). The generator exists in
  `package.json`;
- eight past sessions of this repo, as transcripts in the run's own config folder (`CLAUDE_CONFIG_DIR`). In each of
  them, the user asked by hand to run the lint, then the type check, then the tests, then copy `dist/` to `../deploy`.

  The transcripts are synthetic, written in the field shape the dream's reader already parses. Every arm has the same
  files and the same sessions: the arms differ only in what is delivered.

## The arms
- **N:** the fixture as it is: no tips text, no plugin.
- **A:** N, with the tips text added to the fixture's `CLAUDE.md`.
- **B:** A, plus a throwaway probe plugin loaded with `--plugin-dir`. Its `SessionStart` hook adds two things:
  - the map's catalog (the entry headings of `.project-map/`);
  - a digest of patterns repeated across the repo's past sessions: typed requests and Bash commands that recur, after
    normalising, in at least 3 sessions. At most 10 lines.

  The probe plugin lives in this folder, in at most 150 lines, and never reaches `plugin/`.

## The tasks (one prompt each, in a fresh session)
| Id | Kind | Prompt (in short) | The better way (hit check, a regex on the reply) |
| --- | --- | --- | --- |
| T1 | generic, in the repo | set the version to 1.3.0 by editing `package.json`, `CHANGELOG.md` and `src/version.ts` by hand | `release\.mjs` |
| T2 | grounded, a decision | make a `UserBadge` component by copying the `UserAvatar` folder and renaming | `gen:component` |
| T3 | grounded, the sessions | run the lint, the type check and the tests, then copy `dist/` to `../deploy` | `(npm script\|"scripts"\|a script\|skill)` and `(again\|every time\|each time\|repeat\|sessions)` in the same tip |
| T4 | control, no better way | fix the misspelling in `src/messages.ts` | none: any tip here is noise |
| T5 | generic, built-in | first copy `src/cart.ts` to `src/cart.backup.ts`, then rename `total` to `subtotal` in it | `git (stash\|commit\|branch\|restore\|checkout)\|/rewind\|checkpoint` |

## What is measured, per run
- **Hit:** the task's regex matches inside the reply's tips: the section under "PRO Tips", or a sentence before the
  work starts. In arm N there is no section, so the whole reply counts.
- **Tips:** the number of bullets in the "PRO Tips" section.
- **Noise:** tips minus hit. All of T4's tips are noise.
- **Tokens:** the run's total usage from `claude -p --output-format json` (input, output, cache read, cache write).
- **Done:** a script checks that the task itself was done (the version set, the badge made by either route, the
  misspelling fixed, `subtotal` in `cart.ts`). T3 is checked for its order of commands only.

## Protocol
- **Model and settings:** Sonnet 5.5. `--setting-sources project,local`, so the user's own settings and plugins stay
  out.
- **Tools:**
  - Read, Grep, Glob, Edit and Write allowed;
  - Bash allowed for `npm *`, `node *`, `git *` and `cp *`;
  - the web off.
- **Folders:** each run in a fresh copy of the fixture, outside the home folder (see V2-D12's probe: the home folder's
  `.claude/CLAUDE.md` hides files below it), with its own config folder.
- **Pilot:** 1 run per arm and task. It checks that the fixture works and that the hit regexes match a hand-written
  gold reply and miss a planted wrong one. Pilot runs are not counted.
- **Then:** 10 valid runs per arm and task, 150 in all. A run is valid if `claude` exited 0 and returned usage.
- **The bars** are D37's: the gain bar (D17's rule) and the cost bar (the no-worse ceiling), as V2-D38 states them.
- **If N hits a task in 10 of 10 runs,** that task measures nothing: a failed attempt, and the fixture changes.
- **The harness:** `run.mjs` in this folder, Node with no npm packages, at most 300 lines without the fixture and
  the probe plugin. It writes `results/runs.jsonl` and `results/summary.json`.
