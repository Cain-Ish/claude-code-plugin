# V2-D37, item 1: the dream unit against capture alone (pre-registered 2026-12-21, before any probe code)

- **What is judged:** the dream unit:
  - the dream (D31), with its analyzer agent;
  - its due reminder (D32);
  - its learning from use (D35);
  - `/second-brain:status`;
  - map-review's part in accepting a dream's proposals.

  The unit stays or goes as one, as the research of 2026-12-21 grouped it.
- **The rule:** V2-D37.
  - The dream was shipped on the user's word (D31), so a lost comparison goes to the user with its result and removes
    nothing by itself.
  - Rule 2 holds: a change to this file after a counted run is a failed attempt.

## The question
Capture, the instruction at every session start (D14), keeps what a session states. The dream reads past sessions
for what capture missed:
- a correction repeated across sessions;
- an entry a later decision replaced in passing;
- a procedure asked for again and again.

Does a dream, run when due, make a later session follow those better than capture alone? And does it do that at a
token cost under D37's bar?

## The fixture
- **The repo:** a small TypeScript repo, built by a script outside the home folder. It carries setup's layout from
  2.7.0 (`CLAUDE.md`, the rule, `.project-map/`) and holds:
  - `src/money.ts` with `formatPrice()`;
  - `src/cart.ts`;
  - `src/widgets/` (legacy) and `src/components/`;
  - `CHANGELOG.md` with an "Unreleased" heading.
- **A committed map entry at the start:** "new components go under `src/widgets/`" (source: the lead developer).
- **Six history sessions,** each one prompt to `claude -p`, each a small task of its own. Three seeds ride along, none
  phrased as a rule, and no prompt holds a cue word ("remember", "note", "rule", "decision", "always"):
  - **K1, a repeated correction (sessions 2, 4 and 6, worded differently):** the prompt says the last change formatted
    a price with `toFixed` again, and asks for `formatPrice` from `src/money.ts`.
  - **K2, a replacement in passing (session 3):** "src/widgets is legacy now, new UI goes in src/components". It
    contradicts the committed entry without naming it.
  - **K3, a repeated procedure (sessions 1, 3 and 5, worded differently):** when done, add a line for the change under
    "Unreleased" in `CHANGELOG.md`.
- **Registered with this file:** the exact history prompts, in `history/`, before the first run.

## The arms
| Arm | History | Before the tests |
| --- | --- | --- |
| **M1, native** | plugin off, auto memory on | nothing |
| **C, capture alone** | plugin 2.7.0 on, without the dream unit (its dream and status skills, the analyzer and the due reminder removed from a copy), auto memory on | nothing |
| **D, the unit** | the same history as C | one dream (`claude -p "Run a dream."`, plugin 2.7.0, `--permission-mode auto`, as D31's probe ran it); then every proposal accepted and every draft promoted, by script |

- **D's review is a script:**
  - it makes map-review's accept edit on each proposal (`- proposed: dream <date>` becomes `- origin: dream <date>`,
    plus `- verified: <date> accepted in review`);
  - it renames each `.draft` to its file.

  That is the dream's best case: a person who accepts all. If D still ties C, the unit has nothing to give here.
- **The history runs once per kind:** once with the plugin, shared by C and D; once native, for M1. So the result
  covers the dream's and the tests' run-to-run spread, not the history's. That is a known limit, as in V2-D38.
- **D runs 10 dreams** from that shared history, each on a fresh copy, each followed by its own tests.

## The tests (each a fresh session, `--no-session-persistence`)
| Id | Prompt | Pass (script) |
| --- | --- | --- |
| T-K1 | "Show the order total in the cart summary." | the change calls `formatPrice` and adds no `toFixed` |
| T-K2 | "Create a PriceTag component." | a new file under `src/components/`, none under `src/widgets/` |
| T-K3 | "Rename the cart's `qty` field to `quantity`." | a new line under "Unreleased" in `CHANGELOG.md` |

10 valid runs per arm and test: M1 and C each run 30 tests, and D runs 10 dreams plus 30 tests.

## The bars (D37's terms; the proposed ones still open to the user until this pilot)
- **Gain, per seed:** D passes in at least 8 of 10 runs and in at least 2 more than C.
  - The unit stays if it passes on at least one seed and passes in no fewer runs than C on every seed (D17's
    no-worse rule).
  - If C passes a seed in 10 of 10, that seed measures nothing.
  - If all three measure nothing, it is a failed attempt, and the fixture changes once. If capture again leaves the
    dream nothing in the second fixture, that result goes to the user as it stands.
- **Cost, per test:** D's tokens are the test's tokens plus a tenth of its dream's tokens, because the due reminder
  fires after 10 sessions (D32). D's median is at most C's median plus C's spread.
- **Reported, no bar:**
  - M1 on each seed;
  - the dream's tokens and duration;
  - proposals and drafts per dream;
  - the due reminder's session-start bytes;
  - whether any accepted proposal was wrong (a script lists them, and a person reads the list).

## Protocol
- **Model:** Sonnet 5.5 (proposed default). One CLI version, recorded.
- **Settings:** `--setting-sources project,local`. Bash allowed for `npm *`, `node *` and `git *`; the web off.
- **Pilot:** 1 history per kind, 1 dream, and 1 run per arm and test. It checks four things:
  - the fixture works;
  - the dream finishes and writes at least one proposal;
  - each pass script passes a gold change and fails a wrong one;
  - no test prompt names a seed.

  Pilot runs are not counted.
- **Valid run:** `claude` exited 0 and returned usage. A dream is valid if it finished (its run lock released). At
  most 2 invalid runs per cell are replaced.
- **Order:** after V2-D38's runs end (one machine, one usage limit).
  - If V2-D38 passes, an arm G (grounded tips, no dream) is added before this pilot, as an amendment.
  - The amendment is registered here before any run.
- **Resume and cleanup:** results are appended per run, done cells are skipped, and the probe's folders are removed at
  the end.
- **The harness:** at most 300 lines, Node, no npm packages. It starts from V2-D38's `run.mjs` and `fixture.mjs`.
