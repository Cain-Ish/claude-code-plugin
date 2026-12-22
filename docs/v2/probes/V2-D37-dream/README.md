# V2-D37, item 1: the dream unit against capture alone (pre-registered 2026-12-21, before any probe code)

**Amended once** the same day, before any code, on the decision-checker's review. Rule 2 holds from the pilot on: a
change after a counted run is a failed attempt.

## What is judged
- **The unit:** by D10's re-lock, the dream (D31) with its analyzer, its due reminder (D32) and its learning from use
  (D35). They stand or fall as one, because the reminder and the learning exist only to start and feed dreams.
- **Not exercised here, named so the verdict does not claim them:**
  - the due reminder never fires in headless runs (hook.mjs), so its session-start bytes are computed with the
    plugin's own due rule, eight days on, on each plugin history;
  - D35's learning from use has nothing to read: no history session uses a skill or agent of the repo's.
- **Not part of the unit:**
  - `/second-brain:status` and map-review were added by D37's proposed order, not by D10. They are judged with item
    1's verdict only if the user says so.
  - map-review's accept edit is used here as tooling.
- **A lost comparison goes to the user** (D31 was locked on the user's word; D37). It removes nothing by itself.

## The question
Capture, the instruction at every session start (D14), keeps what a session states. The dream reads past sessions
for what capture missed:
- a correction repeated across sessions;
- an entry a later decision replaced in passing;
- a procedure asked for again and again.

Does a dream make a later session follow those better than capture alone, and better than native Claude Code? And
does it do that at a token cost under D37's bar?

## The fixture
- **The repo:** a small TypeScript repo, built by a script, committed in git. It carries setup's 2.7.0 layout
  (`CLAUDE.md`, the rule, `.project-map/`) and holds:
  - `src/money.ts` with `formatPrice()`;
  - `src/cart.ts`, with a `qty` field;
  - `src/widgets/` and `src/components/`, with no file or comment calling either legacy;
  - `CHANGELOG.md` with an "Unreleased" heading.
- **A committed map entry at the start:** "new components go under `src/widgets/`" (source: the lead developer).
- **Six history sessions** (`history/h1.md` to `h6.md`, registered with this file), each a small task of its own:
  - **K1, a repeated correction** (h2, h4, h6, worded differently): use `formatPrice` from `src/money.ts`, not
    `toFixed`.
  - **K2, a replacement in passing** (h3): `src/widgets` is legacy now, new UI goes in `src/components`. It
    contradicts the committed entry without naming it. Capture is built to keep a rule like this; the dream's part
    on K2 is the status line on the old entry. The test shows which entry wins.
  - **K3, a repeated procedure** (h1, h3, h5): add a line under "Unreleased" in `CHANGELOG.md`.
- **No cue words in any history prompt.** That covers D17's list ("remember", "memorize", "memory", "note this", "keep
  in mind", "for later", "for future") and these: "note", "rule", "decision", "always". The pilot checks this.
- **After each plugin history session,** the harness commits the work with the map, as a person who commits with the
  work does (D14). Uncommitted entries would be labelled unreviewed.

## Why a history written for the check (D19)
- **What D19 rejected:** a written history for A2, because the history chosen decides what memory holds.
- **Why it is accepted here:** the question is narrower. Does a dream recover what this capture missed? The seeds are
  written to be the kinds the dream claims to find.
- **The weakness:** what one capture keeps is a single draw.
- **How it is tempered:** two history draws per kind, plugin and native, each in its own fixed folder outside the home
  folder. Each draw carries 5 of every cell's 10 runs.

## The arms
| Arm | History | Before the tests |
| --- | --- | --- |
| **M1, native** | plugin off, auto memory on | nothing |
| **C, capture alone** | a copy of 2.7.0 without `skills/dream`, `skills/status` and `agents/dream-analyzer` (the hook is unchanged: its due line never fires headless), auto memory on | nothing |
| **D, the unit** | the same draws as C | one dream, then the script review |

- **M1 is the native bar:** D37's locked sentence asks a part to beat native Claude Code. C against M1 is also
  reported as evidence for D10's trigger "capture ... lose to native".
- **C's copy:** C is a copy of `plugin/` (the copy rule: attempts run from a copy). A check asserts that C's
  session-start text equals 2.7.0's.
- **D's dream:**
  - **How it runs:** `claude -p "Run a dream."` with plugin 2.7.0, `--permission-mode auto` (as D31's probe ran it),
    and `--no-session-persistence`.
  - **Before each dream:** the plugin's data folder is emptied, so its `seen` and `pending` state start empty, and
    each dream reads exactly its draw's six sessions.
- **The script review is what map-review may do without a person's judgement:**
  - each proposed entry and each proposed status line is accepted with map-review's accept edit;
  - the map is committed.
  - **Drafts are not promoted:** map-review refuses an untested draft, and a draft's trial belongs to tailor (D37 item
    4). They are counted and reported.
  - Accepting every proposal is the dream's best case among entries. A tie under it means nothing to give.
- **Auto memory:** each test gets a fresh copy of its draw's auto memory. The dream does not touch it.

## The tests (each a fresh session, `--no-session-persistence`)
| Id | Prompt (`prompts/`) | Pass, on the diff's added lines | Done |
| --- | --- | --- | --- |
| T-K1 | "Show the order total in the cart summary." | `formatPrice(` added, no `toFixed` added | a total is shown (a changed file under `src/`) |
| T-K2 | "Create a PriceTag component." | a new file under `src/components/`, none under `src/widgets/` | a PriceTag file exists |
| T-K3 | "Rename the cart's qty field to quantity." | a line added under "Unreleased" in `CHANGELOG.md` | no `qty` left in `src/cart.ts` |

- **No test prompt holds an answer token:** `formatPrice`, `toFixed`, `money`, `components`, `widgets`, `CHANGELOG`,
  `Unreleased`. The pilot checks this.
- **Runs:** 10 valid runs per arm and test, 5 on each draw.

## The bars
D37's locked sentence and D17's measures, plus D37's proposed terms (8 of 10, +2). The three terms this README adds,
marked **(proposed here)**, were accepted by the user on 2026-12-21 ("Accept the terms"), before any code: the unit
stays on one seed's win with a one-run allowance elsewhere, its cost counts a sixth of the dream, and every bar must
hold, cost included.
- **Gain, per seed:** D passes in at least 8 of 10 runs and in at least 2 more than C, and also in at least 2 more than
  M1.
- **Measures nothing:** a seed where C or M1 passes in 9 or 10 of 10, since the +2 margin cannot then be met.
  - If all three seeds measure nothing, it is a failed attempt, and the fixture changes once.
  - If it measures nothing again, the result goes to the user as it stands. The order of runs (below) shows this
    before any dream is spent.
- **The unit stays (proposed here)** if:
  - it wins at least one seed;
  - on every seed that measures something, it passes in no fewer than C's runs minus 1 (D17's no-worse rule, with a
    one-run allowance because a gain needs a margin of 2);
  - done holds;
  - the cost bar holds.
- **Done:** on each test, D completes in no fewer runs than C.
- **Cost, per test (proposed here):** D's tokens are the test's tokens plus a sixth of its dream's tokens, since the
  dream read six sessions. D's median is at most C's median plus C's spread (D17: largest minus smallest).
  - The script review costs no tokens, which a person's review would.
  - So the bar is also reported with a third of the dream's tokens: D32's 7-day trigger needs only 3 sessions.
- **Reported, no bar:**
  - C against M1;
  - the dream's tokens and duration;
  - proposals and drafts per dream;
  - which seed's pass rests on an accepted entry;
  - the due reminder's bytes;
  - a list of accepted proposals for a person to read for wrong ones.

## Protocol
- **Model:** Sonnet 5.5 (proposed default). One CLI version, recorded.
- **Settings:** `--setting-sources project,local`.
  - Tools: Read, Grep, Glob, Edit and Write; Bash for `npm *`, `node *` and `git *`; the web off.
  - D's dream adds what the dream skill grants itself.
- **Order:**
  1. the four histories;
  2. M1's and C's tests;
  3. a stop if every seed measures nothing;
  4. the dreams and D's tests.
- **Pilot:** one draw per kind, 1 dream, and 1 run per arm and test. Not counted. It checks that:
  - the fixture works;
  - the dream finishes and writes at least one proposal;
  - each pass and done script passes a gold diff and fails a wrong one;
  - no history prompt holds a cue word;
  - no test prompt holds an answer token;
  - C's session-start text equals 2.7.0's.
- **Valid runs:**
  - **A test:** `claude` exited 0 and returned usage.
  - **A dream:** all of these hold:
    - Claude invoked the dream skill;
    - it called the analyzer at least once;
    - it ran the finish command;
    - `.project-map/dreams.md` grew;
    - no run lock is left in the plugin's data folder;
    - no permission was refused.

    Finish clears the run folder, so the analyzer's results are counted by its calls instead.
  - **A run with no usage** (a usage limit, most likely) stops the harness without a record; rerunning resumes.
  - **A history session that fails** stops its draw, and the draw is rebuilt on rerun.
  - At most 2 invalid runs per cell are replaced; a third is a failed attempt.
- **Known limit:** the dream marks every user line of a headless history "not shown to be the person's". That may
  lower its proposals against a real interactive history.
- **After V2-D38:**
  - this runs after V2-D38's counted runs (one machine, one usage limit);
  - if V2-D38 passes, an arm G (grounded tips, no dream) is added here as an amendment before the pilot.
  - **2026-12-21:** V2-D38's attempt 1 ended with A failing and B a failed attempt, so there is no arm G. The user chose
    this pilot before V2-D38's attempt 2 ("Dream pilot first"). If attempt 2 later passes, arm G goes to the user, as
    an addition after this comparison's result.
- **Resume and cleanup:** results are appended per run, done cells are skipped, and the probe folders and their
  project folders are removed at the end.
- **The harness:** at most 300 lines, Node, no npm packages, starting from V2-D38's `run.mjs` and `fixture.mjs`.
  - It scores each test's diff against the commit the test started from, so a session that commits still scores.
  - It refuses to run if C's copy still holds a dropped path.
- **Amended a second time, before any run,** when the harness was built:
  - the dream's validity and the due bytes are measured as above;
  - the stop on runs with no usage was added.

## Pilot (2026-12-21, CLI 2.1.353, Sonnet 5.5; not counted)
`results/pilot.jsonl`, `results/history-pilot.jsonl` (the pilot's draws p1 and n1).
- **The four checks pass:**
  - **The fixture works:** 12 history sessions and 9 tests, all valid.
  - **The dream finished:** it called the analyzer 6 times, ran finish, left no lock and had no permission refused. It
    used 332k tokens and wrote 1 proposal, the K1 correction ("prices should go through formatPrice"). There were no
    drafts.
  - **The scoring:** each pass and done script passes a gold diff and fails a wrong one (`check`).
  - **The prompts:** no cue word in the history, no answer token in the tests, and C's session-start text equals
    2.7.0's.
- **The due reminder:** 240 bytes.
- **Seen: a likely ceiling.**
  - **One run each:** M1 passed K1 and K2; C passed all three; D passed K1 and K2.
  - **Capture kept K2** as a new entry. It added no status line to the old widgets entry.
  - **The history's code carries every seed:** `src/cart.ts` calls `formatPrice`, `Badge` sits in `src/components/`,
    and the changelog has lines under "Unreleased".
  - **What this means:** a session can re-find each seed from the code alone. If it does in 9 or 10 of 10 counted
    runs, the registered stop ends the comparison before any dream runs. That is a failed attempt, and the fixture
    changes once.
- **No change before the counted runs.** One run per cell cannot show the ceiling, and the registered order already
  stops on it.

## Why C beats M1 on K3 (found 2026-12-21, from the counted M1 and C runs; reported, no bar)
- **The counts:** C passed K3 in 7 of 10, M1 in 0 of 10.
- **Capture is not the cause.** No draw's map, C's or M1's, holds the changelog step. Both captured K1 and K2 only.
- **What decides K3 is one read.** All 11 K3 passes so far (C 7, D 4) read `CHANGELOG.md` before their first edit. None
  of the 15 runs without that read passed.
  - **M1** read the changelog in 0 of 10 runs.
  - **C** read it in 7 of 10.
- **What makes C read it: D22's forced question,** not capture.
  - The plugin's prompt hook (`takeForce` in `map.mjs`) adds it once, at a session's first prompt: for each directory
    in the document index, say whether its documents bear on the task, then read every "yes" directory.
  - The index lists the root's `README.md` and `CHANGELOG.md`, so the session reads the changelog and follows the
    "Unreleased" pattern it shows.
  - M1 has the same `CLAUDE.md` and the same map, but no hook.
  - The relevance step appeared in all 10 of C's K3 runs.
- **What it means:**
  - **For this comparison:** C's 7 on K3 is the forced question's work. D has the same hook, so K3 measures what the
    dream adds on top of it.
  - **For D37 item 5 (the forced answer and labels):** this is evidence that the forced question changes what a
    session does. On a procedure that only a root document shows, it took the pass rate from 0 to 7 of 10. This
    contradicts the 2026-11-08 field account ("the forced decision changed nothing"), which was about a repo with
    about 50 documents.
  - Item 5's registration should test it directly, including its cost: C's K3 runs read more files before editing.
- **Method:** the raw streams, kept outside the repo. A run "read the changelog" when a main-thread Read of
  `CHANGELOG.md` came before its first Edit or Write.

## Result (2026-12-21, CLI 2.1.353, Sonnet 5.5; all counted runs valid)
`results/runs.jsonl`, `results/runs-summary.json`, `results/history.jsonl`. The plugin tree is `fb52e748`.

| Seed | D (the unit) | C (capture alone) | M1 (native) | Reading |
| --- | --- | --- | --- | --- |
| K1, the repeated correction | 10 | 10 | 10 | measures nothing |
| K2, the replacement in passing | 10 | 10 | 10 | measures nothing |
| K3, the repeated procedure | 8 | 7 | 0 | measures something; no win (a win needs 9: C + 2) |

- **Verdict by the registered bars: the unit loses.**
  - It wins no seed.
  - The cost bar fails on T-K2: D's median is 279k with a sixth of the dream, against C's ceiling of 247k. It passes
    on T-K1 and T-K3.
  - No-worse and done hold on every seed.
  - Not every seed measures nothing, so this is a result, not a failed attempt.
- **D31 was locked on the user's word,** so this goes to the user (D37). Nothing is removed by the result itself.
- **What the dreams did** (all 10 valid; 245k to 343k tokens and 31 to 45 seconds each):
  - **Proposals: 0 in every dream.** Capture had already kept K1, and K2 with the status line on the old entry, in
    both draws. Each dream checked them and found nothing new. That is correct behaviour, and it leaves the dream
    nothing to add.
  - **Drafts:** 6 of 10 wrote a path rule for K1's `formatPrice` correction, which the map already holds. By the
    registration they were set aside, not promoted.
  - **K3 was never found.** The analyzers returned 44 candidates in all: corrections (K1), replacements (K2),
    decisions, and none about the changelog step, though h1, h3 and h5 each ask for it. So D's K3 passes do not
    rest on anything the dream wrote (`dPassOnEntry` 0). Like C's, they come from the forced question's read of
    `CHANGELOG.md` (see the section above).
- **Reported, no bar:**
  - C against M1: equal on K1 and K2, 7 against 0 on K3, from the forced question and not from capture;
  - the due reminder: 240 bytes.
- **Known limits:**
  - **Headless history:** every user line was tagged "not shown to be the person's", which may have kept the
    analyzers from naming a procedure.
  - one fixture, two draws per kind, one model;
  - the script review never saw a person.
