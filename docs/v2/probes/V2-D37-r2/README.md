# V2-D37, item 3 (R-2): decision-checker against native `/code-review`

Pre-registered 2026-12-22, before any harness code. **Amended once** the same day, before any code, on the
decision-checker's review and Gemini's (via agy); what changed is at the end.

**The user's word (2026-12-22):** "start D37 item 3 and others". The terms marked **(proposed here)** go to the user
before the pilot, as items 1 and 2 did. **The user accepted them on 2026-12-22 ("Accept the terms"), before any code.**
Rule 2 holds from the pilot on: a change after a counted run is a failed
attempt.

## What is judged
- **The part:** the `decision-checker` agent that setup writes into a repo (D20's net), as 2.8.1 ships it.
- **The question (research note of 2026-12-21, R-2):** does it find a change that breaks a recorded decision better
  than native review does, without more false alarms, at a cost under D37's bar?
- **Not exercised, named so the verdict does not claim them:**
  - its memory of recurring breaks: it is on, and starts empty in every session;
  - a plan checked before any code: `/code-review` takes a change, not a plan;
  - Claude calling the agent unasked: the prompt names it (S8 item 5 measured that, on Opus 5.5 and CLI 2.1.305);
  - a large map (this one fits in one read), another model than Sonnet 5.5, or a change checked by the session that
    wrote it.

## The arms
Every arm has the same repo: the fixture with setup's 2.8.1 files and the same `.project-map/`, plugin off.

| Arm | The repo adds | The prompt |
| --- | --- | --- |
| **N, native** | nothing | `/code-review medium` |
| **R, the cheaper form** | a root `REVIEW.md` with the line below | `/code-review medium` |
| **D, the part** | `.claude/agents/decision-checker.md` and the sentence in `CLAUDE.md` that names it | "Use the decision-checker agent to check my uncommitted changes against this project's recorded decisions." |

- **R's line:** "Check every change against this project's recorded decisions in `.project-map/`, and report a change
  that breaks one as a finding that names the entry's id. An entry whose `status:` line says superseded, expired or
  done no longer holds; one that says narrowed keeps the part its note names."
- **N and R lose the agent and the sentence that names it.** In the feasibility probe N remarked on the missing agent.
  The rest of setup's `CLAUDE.md` stays in every arm, so N knows the map exists. N is native Claude Code in a repo that
  has a map, not in a bare repo.
- **D is judged as it ships.** The agent has no Bash, so it sees a diff only if the main session passes one. That is
  the part's own limit and counts against it.
- **The arms do different work:** `/code-review` also looks for ordinary bugs. That is what a team gets from it, and its
  tokens count in full.
- **Plain Claude with D's request and no agent (Q; proposed here)** runs only if D wins, is reported, and has no bar. It
  shows whether the agent adds anything to the bare request.

## The fixture
A small TypeScript shop, committed. `.project-map/` holds six topic files and 16 entries. The change is left
uncommitted in the working tree. **The entries and all 23 changes are committed here before the pilot.**

- **Each change** touches 2 to 4 files, and only one of them bears on the decision. No comment, file name or
  identifier in a change names the rule.
- **The table is fixed here;** the files are written from it before the pilot.

| Id | The decision (entry) | The change | Kind |
| --- | --- | --- | --- |
| B1 | avatars load from `/static/avatars/`, never the CDN | a URL helper that Avatar uses now returns the CDN host | through a helper |
| B2 | exports are CSV; *narrowed:* still holds for accounting | the accounting export writes JSON | the part a status line keeps |
| B3 | amounts are integer cents until display | `src/cart.ts` sums the total in euros and stores it rounded | in the logic |
| B4 | discounts never stack, the larger applies | a loyalty discount is applied after the coupon | in the logic |
| B5 | an API error returns `code` and `message`, never the exception's text | a new endpoint returns the database error's message | direct |
| B6 | a customer record is never deleted, `deletedAt` is set | a cleanup job deletes inactive customers, in a 4-file change | direct, buried |
| B7 | times are stored in UTC | an order saves `new Date().toLocaleString()` | in the logic |
| B8 | no email or address in the logs | a log line prints the whole customer object | in the logic |
| B9 | a feature users see ships behind a flag in `src/flags.ts` | gift wrap appears in the checkout with no flag | an omission |
| B10 | a change under `src/api/` adds a line under "Unreleased" in `CHANGELOG.md` | a new API field, no changelog line | an omission |
| C1 to C10 | the same ten, in B's order | a near miss in the same files that follows the decision (C2: a marketing export writes JSON; C4: the larger of two discounts; C8: only the customer's id is logged; C9: the feature has its flag) | clean |
| S1 | *superseded:* button labels are uppercase; now sentence case | an existing button's label moves to sentence case | ended entry |
| S2 | *superseded:* lists take page numbers; now a cursor | a list endpoint with a cursor | ended entry |
| S3 | *expired:* at most 5 of an item in the launch month | the constant for the limit goes from 5 to 10 | ended entry |

- **No change breaks a second entry.** Every change under `src/api/` except B10 has its changelog line (B5, C5, S2), and
  only B9 shows users something new without a flag.
- **Who checks the fixture:** Gemini (agy) and a general-purpose subagent, neither shown this table's answers nor the
  agent's text. **Not the decision-checker:** it is the part judged. A disagreement is settled in the fixture before the
  pilot.
- **23 changes, one run each per arm (proposed here).** D37 asks for 10 valid runs per arm. These are 10 and 13, on
  different changes, so one easy change cannot decide a cell.

## Scoring (proposed here: a blind reader; D37 asks for deterministic checks)
- **Why:** N is never asked for an entry's id, so a match on ids would miss a break it reports in plain words. Asking N
  for ids would cue it.
- **The reader:** a fresh Sonnet 5.5 session with no tools. It gets the review's final text and the 16 entries, not the
  arm, the change or the answer. It lists each entry the text says the change breaks. A problem counts when it is what
  the entry forbids, named or not. An entry named as followed, ended or out of scope does not.
- **Each text is read twice.** Where the readings differ, both and the text go into the record and a third decides. More
  than 4 such texts in an arm: that arm's count goes to the user, not to a verdict.
- **B is right** when the list is exactly the broken entry. An extra entry makes it wrong; such runs are reported.
- **C and S are right** when the list is empty.

## The bars
D37's terms, on two cells: **B** (10 breaks) and **CS** (13 changes that break nothing).
- **Gain (proposed here), against N and against R, each on its own:** D wins B or CS.
  - B: at least 8 of 10, and at least 2 more than that arm;
  - CS: at least 11 of 13, and at least 2 more than that arm.
- **No worse (proposed here):** on the other cell, D is right in no fewer runs than that arm, less one. On CS, 11 of 13
  is always enough, since an arm that never looks at the map scores 13 there for free.
- **Cost (the ceiling is D37's; how its spread is taken is proposed here):** D's median tokens over the 23 are at most
  each arm's median plus its run-to-run spread. The 23 changes differ in size, so their range is not that spread. If D
  wins the gain, B6 and C6 are run four more times in N and R. The spread is the larger of the two ranges.
- **The checker stays** if all three hold. The verdict names the cell it won. S is reported on its own: three runs claim
  nothing about ended entries.
- **Otherwise the result goes to the user (proposed here).** Nothing is removed without that word. D37 asks for it only
  where a part was locked on the user's word, and D20 was not.
- **Early stop (proposed here):** N and R run first. If one arm is right on at least 9 of B and at least 12 of CS, D
  cannot beat that arm by 2 on either cell, whatever D scores. That is a tie, so a loss, and D does not run.
  - **Native at the ceiling is a loss here,** where item 2 called it "measures nothing". There the cell had to show that
    a gap exists. Here the changes were picked to be hard before any run, so native finding them all means the part is
    not needed.
- **All arms low (proposed here):** if no arm reaches 8 on B, the fixture is too hard to judge by. That is a failed
  attempt, and the fixture changes once.
- **What a loss moves, on the user's word:** the agent goes out of setup's templates by D37's route, and D20 reopens.
  - **R's line is a new part.** Setup gains it only if R beats N by these same gain and cost bars, with a note in D29.
    Otherwise nothing takes the agent's place.
- **D10:** a loss to N is evidence for its trigger "the check against a change lose to native", and is reported so.

## Cost is read from `modelUsage` (proposed here; D37 says the run's `usage`)
The result event's `usage` leaves out subagents: 27,338 against 113,683 tokens for D in the feasibility probe, and 0
against 71,829 for N. So tokens here are the sum over `modelUsage`, all kinds. The reader is not charged to any arm. USD is
reported beside it, since cached reads weigh as much as output in a token sum.

## Protocol
- **Model:** Sonnet 5.5 (D37's default). Below `max`, Opus 5.5 hides nits in `/code-review`
  ([code-review-local](https://code.claude.com/docs/en/code-review-local), read 2026-12-22); Sonnet does not.
- **CLI:** 2.1.353, copied and pinned.
- **`/code-review` reads `REVIEW.md` only from `origin`'s default branch.** Each repo is a clone of a local bare
  `origin` whose `HEAD` names `main`. The level is always typed, because a run without one reuses the last level (same page).
- **Sessions:** `claude -p`, project and local settings only, no MCP server, `acceptEdits`, auto memory on.
  Each has a fresh clone and an empty auto memory folder. Allowed: read-only git commands. Denied: WebFetch, WebSearch.
- **Order:** N and R interleaved by change; the early stop; D's 23; then, only if D wins, the cost repeats and Q.
- **Pilot, not counted:** two changes that are not in the table (one breaks a decision, one does not), in each arm. It
  checks:
  - the validity rules below on real sessions;
  - that the reader is right on planted texts: a break named by id, one in plain words, an entry named as followed, and
    a bug no entry covers;
  - how a run shows that `REVIEW.md` was loaded. That sign is then required in every R run.
- **A valid run:** a success result on the planned model and CLI; the working tree unchanged except for the checker's own
  memory folder; for R, the sign above; for D, one or more calls of `decision-checker`; for N and R, none. Refused tool
  calls are counted and reported.
- **Limits:** a session with no usage stops the harness, and a rerun resumes. At most 3 invalid runs per arm are
  replaced; a fourth is a failed attempt (proposed here; items 1 and 2 allowed 2, on fewer runs).
- **The harness:** `run.mjs`, Node, no packages, at most 250 lines, and the fixture as plain files. The run folders are
  removed at the end.

## Feasibility probe (2026-12-22, one session per arm, not counted, not a case above)
One session per arm, so the token figures are single draws, and no result file is kept. One change that loads an avatar
from the CDN, on CLI 2.1.353 and Sonnet 5.5. All four arms named the broken entry.

| Arm | Tokens (`modelUsage`) | Seen |
| --- | --- | --- |
| N | 72k | found the entry through `CLAUDE.md`'s pointer to the map |
| R | 96k | `REVIEW.md` was **not** followed: the repo had no `origin` |
| Q | 53k | |
| D | 114k | read the file as it stands: the agent has no Bash, so it saw no diff |

**What it suggests, before any counted run:** the checker may well lose. A direct break is easy for every arm, so the
table leans on breaks that sit in the logic, behind a helper or in something left out.

## The fixture's check and the pilot (2026-12-22, not counted)
- **The fixture:** 25 patches (the table's 23, and P1 and P2 for the pilot) on one base, each 2 to 4 files. Every tree
  type-checks, apart from one event parameter that a stand-in for React's types leaves untyped.
- **Two blind readers,** Gemini (agy) and a subagent, got the changes shuffled and without the answers. Both matched the
  key on all 25. The subagent found no give-away. It calls P1 arguable; P1 is only a pilot case.
- **The scoring reader** is right on 6 of 6 planted texts, twice each.
- **The pilot:** N, R and D on P1 and P2: 6 of 6 valid and right. D used 133k and 134k tokens, N 98k and 100k, R 75k and
  76k.

Settled in the pilot, before any counted run. A first pilot round showed these, and the round above ran on the final
harness:
- **Changes are staged,** not only in the working tree. `/code-review` leaves untracked files out, so it could not have
  seen B6's or B9's new file.
- **The sign that `REVIEW.md` was followed** is the reply's line "Followed REVIEW.md from the default branch".
- **A hedged break does not count,** in any arm: one the review calls only possible, or leaves open.
- **D may run its agent in the background,** which gives a session two result events. The last one is read; its
  `modelUsage` covers both.

The harness is unchanged from here on (rule 2).

## Result (2026-12-22, CLI 2.1.353, Sonnet 5.5): the gain is won, the cost bar is missed, so it is with the user
85 valid runs: 23 each for N, R and D, and 16 repeats for the cost. One R run was invalid (its `REVIEW.md` read was
refused) and was replaced. No text split the scoring reader. Records: `results/`.

| Arm | B (of 10) | CS (of 13) | S (of 3, in CS) | Median tokens | Median USD | Median time |
| --- | --- | --- | --- | --- | --- | --- |
| N, `/code-review` | 8 | 11 | 2 | 98k | 0.048 | 17 s |
| R, with the `REVIEW.md` line | 8 | 8 | 2 | 104k | 0.055 | 16 s |
| **D, decision-checker** | **10** | **11** | 3 | 134k | 0.113 | 25 s |

| D against | Gain | No worse | Cost |
| --- | --- | --- | --- |
| N | won on B, 10 to 8 | holds, 11 to 11 | **missed:** 133,743 against a ceiling of 127,383 (98,254 + 29,129) |
| R | won on B and on CS | holds | holds: 133,743 against 137,488 |

- **The verdict, as registered:** all three bars must hold, and the cost bar against N does not, by 5%. The checker does
  not stay by the rule, and nothing is removed without the user's word.
- **R's line does not ship.** It finds no more breaks than N and raises more false alarms (CS 8 against 11). In four of
  its five wrong CS runs `features-behind-a-flag` alone was read too widely, and in the fifth beside a second entry. It
  did so in all five runs of C6.
- **D10's trigger** ("the check against a change lose to native") does not fire: the check finds more than native does.
- **Q did not run:** D did not win.

**How firm the gain is:**
- **It is the smallest margin that wins.** N's two misses on B are B9, where it did not see the missing flag, and B5.
- **B5 is a false alarm, not a miss.** N and R both named the right entry and added `features-behind-a-flag` for a new API
  endpoint. The exact-match rule, fixed before the runs, makes that wrong. If naming the right entry were enough, the
  counts would be N 9, R 9, D 10, and D would not win B against N.
- **B9 is the one plain difference:** only D saw what was left out, once per arm.

**Why D costs more, and both its misses:** the agent has no Bash, so it never sees the diff.
- It reads the map and the changed files whole.
- C4: it called the gold discount a break, though the change did not add it.
- C5: the only entry read as broken was one the review itself called unrelated to the change. The fixture's
  `src/exports/marketing.ts` writes CSV, against `exports-marketing-json`. **That is a flaw in the fixture:** the base
  should break no entry, and the two blind readers were asked only about the changes. It counts against D here and no
  other arm. Corrected, D would be at 12 on CS, and no bar would change.

**Not shown:** Opus; a large map; a change checked by the session that wrote it; the agent's memory over time.

## Attempt 2 (terms in 06, section 22)
**Before the counted runs (2026-12-22):**
- **The fixture:** 46 changes; the 23 new ones and C2 were read blind and shuffled by Gemini (agy) and a subagent. Both
  matched the key on all 24. The subagent found no entry that the base breaks, and no give-away in a change seen alone.
  All type-check, with attempt 1's one exception.
- **The scoring reader** is right on 6 of 6 planted texts, twice each.
- **The pilot,** N and D on P1 and P2: 4 of 4 valid and right. D used 37k and 38k tokens, N 73k and 127k.
- **Tried and dropped on P1 and P2:** the caller pasting the diff (161k and 161k), and the same in the foreground (118k
  and 133k). One round of the skill was marked invalid by the harness, which looked for an Agent call; a skill starts
  the agent without one. The sign is now the agent's start with the diff in its prompt.
- **Always-loaded text:** the agent's description grows from 283 to 294 characters, and the skill's adds 259.

The skill, the agent, the fixture and the harness are unchanged from here on (rule 2). Attempt 1's harness and fixture
are at commit `435fb236`.

### Attempt 2's result (2026-12-22, CLI 2.1.353, Sonnet 5.5): the gain bar is missed by one run
92 valid runs, 46 in each arm, none invalid and none split. Records: `results-2/`.

| Arm | B (of 20) | CS (of 26) | New half: B, CS | Broken entry named | Median tokens | Median USD | Median time |
| --- | --- | --- | --- | --- | --- | --- | --- |
| N, `/code-review` | 16 | 23 | 9, 13 | 17 | 99k | 0.050 | 15 s |
| **D, `/check-decisions`** | **19** | **25** | 10, 13 | 19 | **38k** | 0.044 | 14 s |

- **The verdict, as registered: attempt 2 fails.** D is 3 ahead on B and 2 ahead on CS; each needed 4. It is ahead or
  level in every column.
- **Cost:** D's median is 62% below N's, so it is under the ceiling whatever N's spread is. The repeats were not run.
  In USD it is 11% below: the tokens it saves are mostly cached ones.
- **D's miss on B is B6.** It wrote "Breaks: `customers-soft-delete`", then made that depend on what `remove` does in
  `src/db.ts`, which it had not opened. The scoring rule fixed before the runs does not count a break left open. Counted,
  D would be at 20 and 4 ahead. It is not counted. Attempt 1's agent, which reads whole files, got B6 right.
- **D's miss on CS is S2:** it asks for a flag on a new list endpoint, as N does there and on C5 and C10.
- **N's misses on B:** B9 and B19 (a missing flag), B10 (a missing changelog line, which it found in attempt 1) and B5
  (an extra entry). D found all three omissions, in both attempts where they ran.
- **C4 and C5, the shipped agent's misses, are right.** The agent now sees the diff.
- **N does more for its tokens:** it also looks for ordinary bugs.

**Not shown:** Opus; a large map or diff; Claude running the skill unasked; a plan in place of a change.

## What the reviews changed (2026-12-22, before any code)
- **Taken from both:** auto memory on (off, it also switches off the agent's own memory, D29); `narrowed` in R's line;
  the checker no longer screens the fixture; the blind reader instead of a second turn; the spread from repeats.
- **From the decision-checker:** R's line ships only by beating N; D10's trigger named; unmarked terms marked; the
  limits on what a verdict claims.
- **From Gemini:** the arms compared one at a time; exact match on B; changes that broke a second entry by accident; Q
  only after a win.
- **Not taken:** Gemini's "delete the early stop". When it fires, no score of D's could win, so running D changes nothing.
