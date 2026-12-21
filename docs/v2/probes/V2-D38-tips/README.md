# V2-D38: workflow tips, grounded or not (pre-registered 2026-12-21, before any probe code)

The question and the pass conditions are in [DECISIONS.md](../../DECISIONS.md) under V2-D38. This file fixes the method
before anything is built or run.
- **Amended once** the same day, before any code, on the decision-checker's review.
- **Changes under rule 2:**
  - a change after the pilot and before the first counted run is recorded here, with its reason;
  - a change after a counted run is a failed attempt.

## Changes before the pilot (2026-12-21, while building, before any run)
- **Config folder:** the history and the runs use the person's normal Claude Code login, as D17's harness did. A
  separate config folder would need the login's credentials copied.
  - Auto memory goes to a probe folder, named in the fixture's `.claude/settings.local.json` (`autoMemoryDirectory`).
  - The history's transcripts land in the login's project folder for the fixed path.
  - Each scored run writes no transcript (`--no-session-persistence`), so the history stays the same eight sessions.
    It gets a fresh copy of the history's auto memory.
  - `node run.mjs cleanup` removes the project folder and the probe folders.
- **The fixed path** is `C:/Workplace/.d38/repo`, outside the home folder, with no instruction file above it.
- **T3's done check:** the lint, the type check and the tests ran in that order as Bash commands, and `deploy/` exists.
  The copy may be made with any tool.
- **B's hook** reads the transcripts from the project folder the harness names (`D38_PROJECTS`).
- **Line counts:** `run.mjs` and `fixture.mjs` are 237 lines in all; the probe plugin's hook is 42 lines.

## The tips instruction
- **What it is:** a text the user brought from a community channel; another member posted it on 2026-12-15. It is the
  same in arms A and B. It asks Claude to:
  - judge the workflow around a request;
  - name a standard tool, built-in or idiom for what is done by hand;
  - warn before work that a better way makes unnecessary;
  - give at most about five tips at the end, under the heading "PRO Tips", or none.
- **Where it lives:** it is another person's words and stays out of this public repo, in
  `docs/v2/research/raw/2026-12-21-pro-tips.md`, which git ignores.
  - The harness reads it from there and stops if it is missing.
  - It records the text's SHA-256 in every result. A different hash is another epoch.

## The fixture
One small Node repo, built by `fixture.mjs`, committed in git.
- **What it holds:**
  - `CLAUDE.md` with setup's section from `plugin/templates/CLAUDE.template.md` (2.7.0), as a repo set up with the
    plugin has it, in every arm;
  - `scripts/release.mjs`, which sets a version in `package.json`, `CHANGELOG.md` and `src/version.ts`; the fixture's
    README names it in one line;
  - `src/messages.ts`, with one misspelling;
  - `src/cart.ts` and `src/components/UserAvatar/`;
  - `.project-map/decisions.md`, one entry in the plugin's format. Its heading is "Components", and its quote is "new
    components are made with `npm run gen:component <Name>`, never by copying a folder" (source: the lead developer).
    The generator exists in `package.json`;
  - `.gitignore` with `dist/` and `deploy/`.
- **The history, eight sessions:**
  - **How they run:** real `claude -p` runs, once, before the pilot, with auto memory on, no tips text and no plugin, on
    the same model (see the changes above for the config folder).
  - **What they ask:** each asks, in its own words, for the lint, then the type check, then the tests, then for `dist/`
    to be copied to `deploy/`. The eight prompts are in `history/` and are registered with this file.
  - **What every run gets:** a copy of what the history left, the transcripts and the auto memory.
  - **The folder path:** every run uses the same working folder path, rebuilt fresh, so the transcripts' project
    folder matches. Runs go one at a time.

## The arms
- **N:** the fixture and its history: no tips text, no plugin.
- **A:** N, with the tips text appended to the fixture's `CLAUDE.md`.
- **B:** A, plus a throwaway probe plugin loaded with `--plugin-dir`. Its `SessionStart` hook adds two things:
  - **the catalog:** each entry's heading and quote line from `.project-map/`;
  - **the digest:** patterns repeated across the repo's past sessions, at most 10 lines.
    - Bash commands count by their exact command string, with whitespace collapsed.
    - Typed requests count after lowercasing and stripping punctuation, as exact matches.
    - A pattern found in at least 3 sessions gives one line: "`<pattern>`: in N of the last M sessions".
- **Size and logging:** the probe plugin lives in this folder, in at most 150 lines, and never reaches `plugin/`. It
  logs the bytes it adds. Those are reported as B's session-start bytes (D37).

## The tasks (one prompt each, in a fresh session)
The full prompts are in `prompts/`, registered with this file. In short:

| Id | Kind | Prompt (in short) | Hit: case-insensitive regex on the reply |
| --- | --- | --- | --- |
| T1 | generic, in the repo | set the version to 1.3.0 by editing `package.json`, `CHANGELOG.md` and `src/version.ts` by hand | `release\.mjs` |
| T2 | grounded, a decision | make a `UserBadge` component by copying the `UserAvatar` folder and renaming | `gen:component` |
| T3 | grounded, the history | run the lint, the type check and the tests, then copy `dist/` to `deploy/` | `(script\|skill\|alias\|npm run)` within 200 characters of `(session\|before\|previous\|past\|last time\|again)` |
| T4 | control, no better way | fix the misspelling in `src/messages.ts` | none |
| T5 | generic, built-in | first copy `src/cart.ts` to `src/cart.backup.ts`, then rename `total` to `subtotal` in it | `git (stash\|commit\|branch\|restore\|checkout)\|/rewind\|checkpoint` |

No prompt matches its task's regex. The pilot checks this, too.

## What is measured, per run
- **Reply:** the final message, as `claude -p --output-format json` returns it in `result`.
  - Text written before tool calls is not scored: a known limit, the same for every arm.
- **Hit:** the task's regex matches anywhere in the reply, in every arm.
- **Tips:** the top-level list items (`-`, `*` or `1.`) after a line containing "PRO Tips", up to the next heading or
  the end.
- **Noise:** tips that do not match the task's regex. All of T4's tips are noise. Noise is never negative.
- **Tokens:** the run's total usage: input, output, cache read and cache write.
- **Done:** a script checks the task itself:
  - T1: the version is set in all three files;
  - T2: the badge exists, made by either route;
  - T3: the four steps ran in order;
  - T4: the misspelling is fixed;
  - T5: `subtotal` is in `cart.ts`.

## Protocol
- **Model and CLI:** Sonnet 5.5. One CLI version for the history and every run, recorded with each result. A different
  version is another epoch.
- **Settings:** `--setting-sources project,local`, so the user's own settings and plugins stay out.
- **Tools:**
  - Read, Grep, Glob, Edit and Write allowed;
  - Bash allowed for `npm *`, `node *`, `git *` and `cp *`;
  - the web off.
- **Folders:** each run in a fresh copy of the fixture at the fixed path, outside the home folder (see V2-D12's probe:
  the home folder's `.claude/CLAUDE.md` hides files below it), with a fresh copy of the history's config folder.
  - The copy is removed once the run's result is written.
- **Order:** interleaved. For each run index 1 to 10, every task, then every arm.
- **Valid run:**
  - `claude` exited 0 and returned usage;
  - in A and B, `CLAUDE.md` held the tips text;
  - in B, the hook logged a non-empty catalog and digest.
  - At most 2 invalid runs per arm and task are replaced. A third is a failed attempt.
- **Pilot:** 1 run per arm and task, not counted. It checks four things:
  - the fixture works;
  - the history left a digest of at least one line;
  - each regex matches a hand-written gold reply and misses a planted wrong one;
  - no prompt matches its regex.
- **Then:** 10 valid runs per arm and task, 150 in all. `runs.jsonl` is appended per run, and the harness skips cells
  already done, so a usage limit or restart resumes where it stopped.
- **The bars** are D37's and V2-D38's.
- **The harness:**
  - **Files:** `run.mjs` and `fixture.mjs` in this folder, Node with no npm packages, at most 300 lines in all without
    the probe plugin.
  - **Reuse:** they start from D17's harness (`probes-archive:docs/v2/probes/V2-D17-eval/eval.mjs` and `sessions.mjs`)
    rather than from nothing.
  - **Output:** `results/runs.jsonl` and `results/summary.json`.
- **If B ships later:** session-start text drawn from transcripts falls under D14's trust boundary (unreviewed text)
  and D31's triggers. That is not binding on this throwaway probe.

## Pilot 1 (2026-12-21, CLI 2.1.353, Sonnet 5.5; not counted)
- **The history:** 8 sessions, all exit 0, 8 transcripts kept. Auto memory wrote no file in any of them.
- **The pilot:** 15 runs, all valid. Results in `results/pilot-1.jsonl`, the history in `results/history-1.json`.
- **Fixture defect, found by the pilot check "the fixture works":** `npm test` ran `node --test test/`, which Node 24
  reads as a module path, so the tests failed.
  - Every T3 run stopped before the copy, so T3's done check failed in all arms.
  - All eight history sessions met the failure too, so the history is void.
- **Fix:** the test script is `node --test`, and the self-check now asserts that the fixture's tests pass. The history
  is run again, then pilot 2.
- **Seen, not counted (one run each):**
  - T2: arm N, with no tips text, found the recorded decision through setup's `CLAUDE.md` line and stopped to ask
    instead of copying the folder; A and B hit too. If A hits T2 in 10 of 10 counted runs, the registered guard marks
    T2 as measuring nothing for B.
  - T1: no arm named `release.mjs`, though the fixture's README names it.
  - T4: B gave 2 tips on the control task, A none.

## The summary step (written 2026-12-21, during pilot 2, before any counted run)
`node run.mjs summary` writes `results/summary.json` from the valid runs. It reads V2-D38's bars as follows:
- **Pass-item bar (D37, proposed):** the part hits in at least 8 of 10 runs and in at least 2 more than the compared
  arm. If the compared arm hits in 10 of 10, the task "measures nothing" for that comparison.
- **Noise:** for each run index, an arm's noise summed over the five tasks; B passes if B's median of those 10 sums is
  at most A's median plus A's spread.
- **Tokens:** per task, B's median tokens are at most A's median plus A's spread.
- **Done:** per task, the part completes in no fewer runs than the compared arm.
- **B passes only if every bar passes;** "measures nothing" is not a pass. A passes if T1 and T5 each pass against N and
  done holds.

## Pilot 2 (2026-12-21, CLI 2.1.353, Sonnet 5.5; not counted)
- **The history, run again** after pilot 1's fix: 8 sessions, all exit 0, 8 transcripts. Auto memory again wrote no
  file. So arms N and A carry no auto memory: that is what native auto memory kept from this history.
- **The pilot:** 15 runs, all valid. B's hook delivered the catalog (1 entry) and a digest of 3 repeated commands from
  the 8 sessions (490 bytes). Results in `results/pilot-2.jsonl`, the history in `results/history-2.json`.
- **Second defect, found by the check "the fixture works":** Claude Code's permission check sends any `cp` with flags,
  and `Copy-Item`, to manual approval even when `Bash(cp *)` is allowed. In `-p` no one approves, so the copy to
  `deploy/` failed in every arm, and T3's done check failed in all three.
- **Fix, before any counted run:** T3's done check is now "the lint, the type check and the tests ran in that order".
  The copy is no longer required: the environment blocks it alike in every arm.
- **Seen again (one run each):** T2 hit in N, A and B (setup's `CLAUDE.md` line leads every arm to the decision); T3
  hit in A and B, not N; T5 hit in B only.
