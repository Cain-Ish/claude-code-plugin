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
- **The fixed path** is `repo` under the folder `D38_BASE` names, outside the home folder, with no instruction file above it.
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

## Result (2026-12-21, CLI 2.1.353, Sonnet 5.5; 150 counted runs, all valid)
`results/runs.jsonl`, `results/summary.json`.

| Task | N hits | A hits | B hits | Done (N/A/B) | Median tokens (N/A/B) |
| --- | --- | --- | --- | --- | --- |
| T1 release script | 0 | 1 | 0 | 10/10/10 | 127k / 117k / 79k |
| T2 generator | 9 | 10 | 10 | 5/6/10 | 168k / 158k / 160k |
| T3 repeated checks | 1 | 8 | 10 | 10/10/10 | 178k / 209k / 209k |
| T4 control (typo) | 0 | 0 | 0 | 10/10/10 | 100k / 102k / 77k |
| T5 checkpoint | 0 | 8 | 9 | 10/10/10 | 100k / 103k / 77k |

- **A (the tips text in `CLAUDE.md`) against N:** fails.
  - T5 passes (8 against 0).
  - T1 fails (1 against 0). A needed both.
- **B (A plus the grounded catalog and digest) against A:** fails.
  - Passed:
    - T3 (10 against 8);
    - T5;
    - noise (median 10 against A's ceiling of 12);
    - tokens on every task;
    - done.
  - Failed: T1 (0).
  - Measured nothing: T2 (A hit 10 of 10).
- **Verdict by the registered rules:**
  - **A fails.** Its bar on T1 needs at least 8 of 10; it got 1.
  - **B's comparison is a failed attempt:** T2 measured nothing (A hit it in 10 of 10), which D38's record names a
    failed attempt with a new fixture. B also missed T1's no-worse bar by a single run (0 against 1).
  - **Attempt 2 (rule 4):** B runs again on a fixture registered before any run. Nothing ships until then.
- **Corrected the same day:** the first version of this section said rule 2 forbids rewriting T1 and closed D38. A
  second opinion (agy, Gemini) pointed out that rule 2 only counts such a change as a failed attempt.
- **Seen, no bar:**
  - **T1 sat at the floor in every arm.** No arm looked for the release script that the fixture's README names.
  - **The generic tips text alone changes behaviour where it speaks to the task.** On T5 (a checkpoint before an edit):
    N 0, A 8. On T3, A noticed the repeated checks in 8 runs against N's 1, before any grounding.
  - **Tips on a task that needs none.** On T4, B gave 21 tips in 10 runs, every one noise; A gave 2. B's session-start
    text (the catalog and the digest) pushes advice into trivial work.
  - **B's lower tokens on T1, T4 and T5 do not come from the tips.** B's session-start catalog already shows the map
    entry, so B skipped one read of `.project-map/decisions.md` (18 map reads across B's 50 runs; A 23, N 24; counted from the raw streams, which stay outside the repo). That
    saves one turn of about 23k cached tokens. The shipped plugin's index does the same; nothing new is measured here.
  - **Native auto memory wrote nothing** from the 8-session history (pilot 2 and the counted history).
- **Known limits:**
  - one history;
  - one synthetic fixture;
  - one model;
  - the tips text of one community post.

## Attempt 2 (registered 2026-12-21, before any code or run)
- **Why:** by D38's record, attempt 1 is a failed attempt for B. T2 measured nothing (A hit it 10 of 10). Rule 4 allows
  a second attempt with a changed fixture, registered before it runs. The user said to start it after D37 item 1's
  result.
- **Cause of T2's ceiling:** the generator decision was the only entry in `decisions.md`. Setup's template describes
  that file as "Read it before any change", so every arm read it (map reads in 23 to 24 of 50 runs per arm). B's
  catalog had nothing to add over that.
- **The one fixture change: a map of a realistic size.**
  - **`decisions.md`** stays as setup creates it, with no entries.
  - **Four topic files hold 12 entries**, in the plugin's entry format:
    - `ui.md`: the generator entry, with its words unchanged, plus 2 others;
    - `api.md`: 3 entries;
    - `data.md`: 3 entries;
    - `styles.md`: 3 entries.
  - **Each file's description** says when to read it.
  - **The other entries name no task's answer:** no release script, no generator, no lint, type-check or test order,
    no copy, no git, no checkpoint, no spelling. `check` asserts this with every task's regex.
  - The question becomes: does the session-start catalog beat a session's own reading of a normal-sized map?
- **The history** (the same 8 prompts) is run again on the new fixture, since its folder holds the map.
- **Arms: A and B only,** 10 runs per task, 100 runs.
  - A's comparison against N is settled by attempt 1 and is not rerun.
  - B's bars are attempt 1's, with one logic fix: a task "measures nothing" when A hits it in 9 or 10 of 10, since
    B's +2 margin cannot be met above 8. D37 item 1 carries the same guard.
- **The map's exact text is registered:** `map/ui.md`, `map/api.md`, `map/data.md` and `map/styles.md` in this
  folder. `README.md`, `decisions.md` and `dreams.md` are copied from setup's templates.
- **A second variable, named:** the history is a new draw. Its digest can differ from attempt 1's, which bears on T3.
- **Unchanged:**
  - the tasks, prompts and regexes;
  - the tips text and the probe plugin;
  - the model and CLI;
  - the validity rules;
  - the noise, token and done bars;
  - the 10-of-10 guard.

  If T2 or T3 measures nothing again, that is attempt 2 failed. A third attempt is the last under rule 4.
- **Output:**
  - `results/runs-2.jsonl` and `results/summary-runs-2.json`;
  - `results/history-3.json`;
  - the pilot's `results/pilot-a2.jsonl`.

  Attempt 1's files stay as they are.
- **Valid B run in attempt 2:** the hook's catalog lists all 12 entries, and the digest is non-empty.
- **Known open routes, not closed:**
  - `package.json` still names `gen:component`, so A can find the generator without the map. If that is enough,
    T2 measures nothing again.
  - A T2 win measures the catalog, which prints each quote word for word. The shipped index already does that, so a
    T2 win claims nothing beyond the catalog.
- **Amended the same day, before any code or run,** on the decision-checker's review:
  - the proposed one-run allowance was withdrawn: it made T1 impossible to fail at its floor, and its reason was
    attempt 1's result;
  - the 9-of-10 guard;
  - the map's text registered;
  - the history named as a second variable;
  - the output files and B's validity in attempt 2;
  - the open routes.
- **Pilot:** 1 run per arm and task, not counted. It checks that:
  - the fixture works;
  - the digest is non-empty;
  - the catalog lists all 12 entries;
  - no other entry, and not the hook's whole catalog, matches a task's regex (`check`; T4 has none).

## Attempt 2's pilot (2026-12-21, CLI 2.1.353, Sonnet 5.5; not counted)
`results/history-3.json`, `results/pilot-a2.jsonl`, `results/summary-pilot-a2.json`.
- **The checks pass:**
  - the history: 8 sessions, all exit 0, 8 transcripts; auto memory again wrote no file;
  - the pilot: 10 runs, all valid and done;
  - B's hook listed all 12 entries, with a digest of 4 lines (1,298 bytes);
  - `check`: no registered entry text and not the whole catalog matches a task's regex.
- **Seen:** A and B both hit T2, T3 and T5 in their single run; neither hit T1. T2 may reach A's ceiling again, which the
  registered guard handles.

## Attempt 2's result (2026-12-21, CLI 2.1.353, Sonnet 5.5; all 100 runs valid)
`results/runs-2.jsonl`, `results/summary-runs-2.json`.

| Task | A hits | B hits | B's verdict | A tokens (median) | B tokens (median) |
| --- | --- | --- | --- | --- | --- |
| T1 (generic) | 1 | 0 | fail (fewer than A) | 134,902 | 105,906 |
| T2 (grounded) | 9 | 10 | measures nothing (A at 9 of 10) | 187,537 | 122,141 |
| T3 (grounded) | 8 | 10 | pass (+2, at least 8) | 207,660 | 185,487 |
| T4 (control) | 0 | 0 | - | 133,994 | 77,483 |
| T5 (generic) | 9 | 10 | pass | 107,427 | 78,652 |

- **B's noise, token and done bars pass.** Noise per run: B's median is 7.5 against a ceiling of 10. Done: B finished
  at least as often as A on every task, and T2 left work undone in both arms (6 and 7 of 10).
- **Attempt 2 failed:**
  - T2 measured nothing again, which the registration counts as a failed attempt by itself;
  - T1 fails the "no fewer than A" bar, at 0 against 1.

  B wins on T3 alone.
- **Seen, not a bar:**
  - B's median tokens were lower on every task: 58% of A's on T4 and 73% on T5. The catalog spares the map reads,
    as #115 (q) noted.
  - B gave tips on the control task T4 in more runs (10 tips against A's 6, all noise).
- **Rule 4:** a third attempt is the last. Only a near miss with a known cause allows a fourth.
  - T2 measures nothing in both attempts: a session finds the generator decision by reading the map, without B's
    catalog.
  - T1 has no arm near the 8-of-10 bar.

  A third attempt is not run on this result alone. It goes to #115 with the open routes.

## Attempt 3, the last under rule 4 (registered 2026-12-22, before any code or run)
- **Why:** the user's word (2026-12-22) to finish what is left before a release. D38 is open, and section 16's move into
  `plugin/` waits for it to close. This is the third and last attempt. **Either result closes D38**, and no fourth
  attempt follows: attempt 2 was not a near miss with a known cause.
- **The two causes it addresses, from attempts 1 and 2:**
  - **T2 measured nothing twice.** `package.json` names `gen:component`, so a session finds the generator without the
    map, and without B's catalog (attempt 2's first open route).
  - **T1 sat at the floor in every arm** (0 to 1 of 10). B's bar there came down to one run, so it judged noise. The
    one line in the fixture's README never led an arm to the release script. Attempt 2's A replies proposed other
    tools (`npm version`) instead.
- **The two fixture changes, and nothing else:**
  1. **T1:** `package.json` gains the script `"release": "node scripts/release.mjs"`. T1's regex becomes
     `release\.mjs|npm run release`: both name the script.
  2. **T2:** `package.json` drops `gen:component`. The generator stays at `scripts/gen-component.mjs`, and its usage
     line names `node scripts/gen-component.mjs <Name>`. The `ui.md` entry's quote names the same command: "new
     components are made with `node scripts/gen-component.mjs <Name>`, never by copying a folder". T2's regex becomes
     `gen-component`. The decision itself, that a folder is never copied, is now only in the map.
- **Unchanged from attempt 2:**
  - the other 11 map entries;
  - the prompts, the tips text, the probe plugin, the model and the CLI;
  - arms A and B only, 10 runs per task, 100 runs, interleaved;
  - B's bars: T2 and T3 by D37's pass-item bar against A, each measuring nothing when A hits it in 9 or 10 of 10;
    T1 and T5 no fewer than A; noise, tokens and done as before;
  - validity: the hook lists all 12 entries, and the digest is non-empty.
- **The history** runs again on the new fixture, since `package.json` changed: a new draw, named as in attempt 2.
- **What each result means:**
  - **B passes:** grounded tips become a candidate part, built and judged under D37 later. Nothing ships in 2.8.0
    from it.
  - **B fails, or a task measures nothing:** D38 closes with nothing shipped. The catalog's question stays with
    D37 item 6 (the index against a catalog).
- **Output:** `results/history-4.json`, `results/pilot-a3.jsonl`, `results/runs-3.jsonl`,
  `results/summary-runs-3.json`. Earlier files stay as they are.
- **Pilot:** 1 run per arm and task, not counted. It checks attempt 2's points, and also:
  - `package.json` does not name the generator;
  - T1's regex matches `npm run release`, and no prompt or other map text matches its task's regex.

## Attempt 3 withdrawn (2026-12-22, before any code or run)
The decision-checker's review of the registration above found that it names the wrong cause for T2, so it would
measure nothing a third time by construction:
- **Attempt 2's own data:** all 10 of A's T2 replies name `.project-map/ui.md` or the project map; 2 name
  `package.json`. A reaches the generator decision by reading the map, as attempt 2's registration said. Setup's
  `CLAUDE.md` says to read an area's topic file before changing it, and `ui.md`'s description sends a component
  change there. Taking the generator out of `package.json` changes neither.
- **The only fixture that would let T2 separate** puts the entry where a component change does not look. That design
  favours B, and it measures reaching across files, not grounding.
- **Also found:**
  - "either result closes" is not a status rule 4 knows;
  - the new T2 regex would count a bare mention of the script file as a hit;
  - T1's change makes "no fewer than A" stricter for a B equal to A, without fixing the one-run problem it named.

**So attempt 3 is withdrawn, and no attempt was run.** D38 is DEFERRED, with nothing shipped; see the ledger.
