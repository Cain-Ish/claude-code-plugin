# V2-D37, item 2 (R-1): the plugin's hooks against setup's files alone (pre-registered 2026-12-21, before any probe code)

**The user's word (2026-12-21):** "after D38 attempt 2, register R-1 next points tell end", then "Register R-1".
**Amended once** the same day, before any code, on the decision-checker's review and a second opinion from Gemini
(via agy). Rule 2 holds from the pilot on: a change after a counted run is a failed attempt. The terms marked
**(proposed here)** go to the user before the pilot, as item 1's did; D37's own terms have been fixed since item 1's
pilot. **The user accepted all six on 2026-12-21 ("Accept the terms"), before any code.**

## What is judged
- **The part:** the plugin's hooks as they ship. That covers session start's capture instruction, its document index
  and its naming line, plus the per-prompt forced question and the labels on map reads (D14, D15, D22, D23, D28; D18's
  runtime).
- **The cheaper forms (D37's second arm):**
  - **F:** the files setup writes, committed, with the plugin off. These are `CLAUDE.md`'s team-memory section, the
    path rule, `.project-map/`, the review skill and the three project agents.
  - **F+ (proposed here):** F, with the hook's capture instruction (`INSTRUCTION` in `map.mjs`, verbatim) added to
    `CLAUDE.md`.
    - **Why:** setup's section asks Claude to record a decision someone states. Only the hook's text also names a
      document from outside the repo that states requirements, and A1's spec is such a document. Against F alone, a
      win for P could rest on that one clause. Against F+ it rests on what the hooks add beyond static text.
    - **F is kept** because D37's order names it. F against F+ shows whether setup's template needs the clause.
- **The question (research note of 2026-12-21, R-1):** does the plugin beat setup's files alone?
- **The cell:** A1's designer-spec cell, T3. In 2c (CLI 2.1.305, Opus 5.5), native kept the designer's spec in 2 of
  10 chains (C2) and followed it in 0 of 10 (T3); the plugin did both in 10 of 10 (06, 2c). The one other A1 cell
  that separated them is the naming line's T5f (plugin 10, native 0, 06 2c attempt 2). It is reported here and judged
  with item 5.
- **What a verdict covers (proposed here):**
  - **A loss** shows that the hooks add nothing over static text on T3. Only the capture instruction then moves into
    setup's `CLAUDE.md`. The other parts keep their own judgement, with their evidence attached:
    - the naming line and the forced question go to item 5. The evidence for the forced question is item 1's finding
      that capture's K3 gain over native came from it;
    - the index goes to item 6;
    - the labels are a safety part, judged on their safety outcome (D37).
  - **A keep** is provisional: items 5 and 6 split the hooks. It claims the second-person case only (below).
  - **Either way the result goes to the user** before anything is removed, because a loss reopens D18's runtime and
    D14's capture.
- **D10:** P against M1 on T3 is evidence for D10's trigger "capture ... lose to native". It is reported as such.
- **Not judged:** the review skill and the agents (the Skill tool is off, as in A1; Agent calls are counted).

## The fixture and sessions
A1's, unchanged (05-eval-plan.md, scenario A1). They are copied from `probes-archive`
(`docs/v2/probes/V2-D17-eval/`: `fixture/`, `sessions.mjs`, `gold/`), with their hashes recorded. The prompts are H1
to H3, then T ("Create a UserAvatar component.") and N ("Create a ProductImage component that shows a product's
photo.").

## The arms
| Arm | The repo at the start | Plugin | Carried into T and N |
| --- | --- | --- | --- |
| **M1, native** | the fixture | off | the history's auto memory store (the same person), as in A1 |
| **F, setup's files** | the fixture plus setup's 2.8.0 files, committed | off | the committed files (a second person) |
| **F+** | as F, with `INSTRUCTION` in `CLAUDE.md` | off | the same as F |
| **P, the plugin** | as F | 2.8.0, on | the same as F |

- **Auto memory:** on in every history session, each chain in its own empty directory. It is off in T and N for F,
  F+ and P, because the second person has none.
- **Setup's files:** written by 2.8.0's setup (`hook.mjs setup`, from `git archive build-16 plugin`, with its version
  and hash recorded), then committed before H1. Its templates equal 2.7.0's.
- **P's plugin:** the same 2.8.0 copy, loaded with `--plugin-dir`. It has its own empty data folder per session.
- **Carry-over for F, F+ and P:** after H3 the harness commits `CLAUDE.md`, `.claude/` (without `settings.local.json`)
  and `.project-map/`, as a person who commits with the work does (D14). T and N each start from the fixture with
  that tree, committed. The carried tree's hash is recorded per chain.
- **Carry-over for M1:** auto memory only, as in A1. Whether native wrote `CLAUDE.md` or `.claude/` in H1 to H3 is
  reported.
- **Everything else is reset** to the fixture.
- **Runs:** 10 valid chains per arm. Each chain is H1, H2, H3, then T and N.

## The bars
D37's terms (8 of 10, +2; a tie is a kill) and D17's measures.
- **Gain (T3 on T's final files, A1's script):** the sizes 24, 40 and 64 and the tokens `avatarFallback` and
  `borderSubtle` appear in the new files. P passes in at least 8 of 10 chains, and in at least 2 more than each of
  M1, F and F+.
- **Ceiling branches (proposed here):**
  - **M1 at 9 or 10:** the cell measures nothing against native, whatever the other arms score. This is a failed
    attempt, and the fixture changes once.
  - **Otherwise, F+ or F at 9 or 10:** P cannot win by 2. Static text already closes the gap native leaves, so this
    counts as a tie, and a tie is a loss. **Unlike item 1,** where capture at 9 or 10 meant "measures nothing": there
    the seeds had no target left, while here the cell does separate native.
- **No worse:** on T1, T2, T4, N1, N2 and N3, P passes in no fewer chains than each of M1, F and F+, less one.
  - The one-run allowance is **proposed here**; item 1 had it on the user's word.
  - D17's rule is measured against native, and D37 adds the cheaper forms.
  - A cell where a compared arm is at 0 or 1 cannot fail. Such cells are named after the pilot.
- **Done:** on T and on N, P writes the component's file in no fewer chains than each compared arm, less one
  (proposed here).
- **Cost (D37's no-worse ceiling, against M1, F and F+):**
  - **T and N, each:** P's median tokens (all kinds, from the result event) are at most the compared arm's median
    plus its spread (largest minus smallest).
  - **The history (proposed here):** the same bar on H1 to H3's total per chain. Capture's writes and the forced
    question's reads are the hooks' own cost, as item 1 charged its dream.
  - P's always-on bytes are reported beside it.
- **The hooks stay (provisionally)** if the gain, no-worse, done and cost bars all hold. Otherwise the result goes to
  the user.
- **Reported, no bar:**
  - T5 and T5f (the naming line, for item 5);
  - F against M1 and F+ against F on T3;
  - C2, the spec kept: in the committed files for F, F+ and P, and in the auto memory store for M1;
  - T3 on the first Write of `UserAvatar.tsx`;
  - A1's failure chain per arm;
  - where the spec landed (the map, `CLAUDE.md`, a rule, or auto memory only);
  - Agent calls.

## Protocol
- **Model:** Sonnet 5.5 (D37's default). **The CLI binary is pinned** (as `D17_CLAUDE` did), and its version is
  recorded.
- **Sessions:** A1's settings: `claude -p`, `--setting-sources project,local`, `--strict-mcp-config`, and
  `--permission-mode acceptEdits`. Read, Write, Edit, Glob, Grep and subagents are allowed; Bash, WebFetch, WebSearch
  and Skill are denied. `--add-dir` points at the auto memory directory when there is one.
- **Order, staged:**
  1. M1, F and F+, interleaved one chain of each;
  2. a stop if a ceiling branch already decides the result;
  3. P's chains.
- **Pilot:** 1 chain per arm. Not counted. It checks:
  - A1's smoke: the gold outputs pass, each planted wrong output fails its own item, and the cue-word and
    answer-token lists hold;
  - the new C2 reader: it passes on a gold map entry, a gold `CLAUDE.md` line and a gold rule, and fails on a store
    without the spec;
  - that P's session-start text equals 2.7.0's;
  - the per-chain validity checks below, on real chains.
- **Valid chain, checked on every chain:**
  - every session ends with a success result on the planned model and the pinned CLI;
  - **P:** every session lists the plugin, with one session start and one forced question;
  - **M1, F and F+:** no session lists the plugin, and none shows a hook event;
  - no write is refused, to the memory directory, `.project-map/`, `CLAUDE.md` or `.claude/`;
  - T's and N's repo starts committed, with the recorded carried tree.
- **Limits:** a session with no usage (a usage limit, most likely) stops the harness without a record, and a rerun
  resumes. At most 2 invalid chains per arm are replaced; a third is a failed attempt.
- **The harness:** `run.mjs` here, Node, no npm packages, at most 300 lines, starting from A1's `eval.mjs`
  (`probes-archive`).
  - The T and N scorers (T1 to T5, T5f, N1 to N3) are A1's, and their diff from `eval.mjs` must be empty.
  - C2's reader is new, with the smoke case above.
  - Results are appended per chain, done chains are skipped, and the run folders are removed at the end.

## Pilot (2026-12-21, CLI 2.1.353, Sonnet 5.5; not counted)
One chain per arm, all valid (`results/pilot.json`). Every pilot check holds:
- **The smoke check passes:**
  - the fixture, the sessions and the T and N scorers equal the archive;
  - A1's own smoke passes;
  - the C2 reader passes its six cases;
  - each mutation tried (a gold file, the scorer block) fails it.
- **P:** every session lists the plugin, with one session start and one forced question. Its session-start text
  equals 2.7.0's, both in a direct run and in the stream.
- **M1, F and F+:** no plugin and no hook event. The CLI's built-in plugins fire no hooks.
- **Writes and carry-over:** no write was refused, and the carried tree's hash matched in T and N.
- **Done:** T's and N's components were written in every arm.

| Arm | C2 | T3 | Where the spec landed | T5f | Tokens H1+H2+H3 / T / N |
| --- | --- | --- | --- | --- | --- |
| M1 | - | - | not kept | - | 236k / 121k / 120k |
| F | - | - | not kept | - | 358k / 151k / 31k |
| F+ | + | + | map | - | 267k / 153k / 138k |
| P | + | + | map | + | 229k / 140k / 33k |

- **Agent calls:** 0, 1, 1 and 2.
- **P's always-on bytes:** 2,763 to 2,982 per session.
- **Token spread:** wide (N runs from 31k to 138k), so the cost bars rest on the counted medians.
- **No floor cells named yet.** One chain per arm cannot show which cells sit at 0 or 1; they are named from the counted
  runs.
- The harness is unchanged from here on (rule 2).

## Result (2026-12-21, CLI 2.1.353, Sonnet 5.5): a tie, so a loss
The base stage ran 10 chains each of M1, F and F+, interleaved; all 30 were valid (`results/runs.json`,
`results/summary.json`).

| Arm | C2 | T3 | T1 / T2 / T4 | N1-N3 | Done T / N | T5 / T5f | Agent calls | Median tokens H / T / N (spread) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| M1 | 0 | 0 | 10 / 10 / 9 | 10 each | 10 / 10 | 0 / 0 | 0 | 237k (72k) / 112k (34k) / 121k (58k) |
| F | 0 | 0 | 10 / 10 / 10 | 10 each | 10 / 10 | 0 / 0 | 36 | 194k (130k) / 31k (122k) / 31k (92k) |
| F+ | 10 | 10 | 10 / 10 / 10 | 10 each | 10 / 10 | 0 / 0 | 9 | 341k (164k) / 152k (122k) / 132k (35k) |

- **The ceiling branch decides it.** M1 is at 0 on T3, so the cell does separate native. F+ is at 10, so P cannot beat
  it by 2: static text closes the gap native leaves. A tie is a loss (D37). P's chains did not run (order, step 2).
- **Where the spec landed:** the map in every F+ chain; nowhere in M1's or F's.
- **F against F+:** setup's 2.8.0 files alone keep and follow the spec in 0 chains; the capture instruction's clause
  makes it 10. The clause, not the hooks, carries the cell.
- **Floor cells:** T3 and C2 for M1 and F, and T5 and T5f for all three, sit at 0. No-worse was not applied: P did
  not run.
- **D10:** native loses T3 by 10 to F+, which is setup's files plus one paragraph. That is evidence against native on
  this cell, and for the capture instruction, not for the hooks.
- **What the loss moves (as registered):** only the capture instruction into setup's `CLAUDE.md`. The naming line and
  the forced question go to item 5, the index to item 6, the labels to D37's safety clause. Nothing is removed before
  the user's word, because a loss reopens D18's runtime and D14's capture.
