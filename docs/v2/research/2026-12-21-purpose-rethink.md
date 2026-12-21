# The purpose rethink (2026-12-21): is second-brain still needed, and for what?

**The user's request (2026-12-21, spelling corrected):** "We need to rethink the purpose of the plugin. Based on the
newest Anthropic changes and already delivered features, our second brain and ICM approach can be invalid. Ergo we
need to check what we have, what the purpose of the plugin was, and modify its code and description. Make a deep
research of the plugin and Anthropic's features, look into our concept, and run a swarm of agents for research and a
brainstorm session."

Under `01-process.md` rule 3, this note decides nothing on its own. It reopens V2-D10 (scope) by the user's word,
records what the research found, and proposes the purpose and the cuts. Each cut names the check or the user's word it
still needs.

**How it was run:**
- **Research, three subagents in parallel:**
  - Claude Code's docs and changelog, 2.1.330 to 2.1.353 (`code.claude.com/docs/en/`);
  - Anthropic's announcements since 2026-09-01;
  - a feature-by-feature inventory of `plugin/` at 2.7.0, against the ledger, 06 and the research notes.
- **Gemini through `agy`:** the research brief could not run. Its web tool needs a permission that a headless
  plan-mode run cannot grant, and the run was not given `--dangerously-skip-permissions`. Gemini 4 Neon (High) was
  used for the brainstorm instead, which needs no web.
- **Brainstorm, five lenses on one brief:**
  - the minimal core;
  - a pivot of purpose;
  - the user and the field;
  - the defender (the ledger's locked decisions and the migration risk);
  - Gemini, briefed to attack the purpose.
- **Then:**
  - the facts the lenses cited were checked in 06 and the code before this note used them (section 4);
  - an advisor review of the synthesis.

Tags: **[P]** a primary page or changelog was read; **[S]** a secondary source only (press, search summary, user issue).

## 1. What Anthropic ships now (2026-12-21)

**Memory**
- **Auto memory** [P]:
  - on by default, per machine and per repo (`~/.claude/projects/<project>/memory/`), not committed. `MEMORY.md`
    loads its first 200 lines or 25 KB ([memory](https://code.claude.com/docs/en/memory));
  - **2.1.348 (2026-12-15):** `MEMORY.md` is no longer presented as instructions to follow exactly, and strict rules
    belong in `CLAUDE.md` ([changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md));
  - no team or shared auto memory is documented.
- **Dreaming:** no Auto-dream in the memory docs, the settings reference or the changelog [P].
  - User issues describe an `autoDreamEnabled` setting held off by a server flag on 2.1.347 [S].
  - If it ships, it consolidates personal auto memory, not a team's.
  - This settles the conflict between the 2026-11-20 note (yes, per a collaborator's comment) and the 2026-11-25 note
    (none in the docs): it is undocumented and, by reports, off.
- **Agent memory** [P] ([sub-agents](https://code.claude.com/docs/en/sub-agents)):
  - `memory: project` writes `.claude/agent-memory/<name>/`, committed, the "recommended default scope";
  - it is old (2.1.33).
- **Projects** (redesign, public beta, 2026-09-17) [P] ([claude-projects](https://code.claude.com/docs/en/claude-projects)):
  - a project memory of requirements, decisions and pitfalls;
  - one user only, not shareable;
  - cloud threads skip repo hooks and `.claude/settings.json`.
- **Managed Agents** [P] ([dreams](https://platform.claude.com/docs/en/managed-agents/dreams)):
  - memory stores with versions;
  - Dreams consolidate 1 to 100 transcripts into a store a person reviews;
  - API only, research preview.

**Instructions and layout**
- **AGENTS.md** is read natively when there is no `CLAUDE.md` (2.1.277, 2026-09-18) [P]. With both present,
  `CLAUDE.md` wins unless the "Project instructions" setting says to read both.
- **`/doctor` and `/doctor prompt-audit`** (2.1.283, 2026-09-25; widened in 2.1.335) [P]: check `CLAUDE.md`, rules,
  skills, agents and commands for stale paths, contradictions, broad ask-first rules and always-delegate lines. They
  propose edits and change nothing until approved.
- **"Rethinking Claude Code best practices"** (2026-12-16) [P]
  ([post](https://claude.dev/blog/rethinking-claude-code-best-practices/)):
  - a short `CLAUDE.md`, with the reason for each rule and no MUST or IMPORTANT;
  - procedures in skills;
  - hard rules as deny rules, hooks or CI, with one sentence kept in `CLAUDE.md`;
  - pull requests list the decisions made, the risk and how to revert;
  - `REVIEW.md` and `CODEOWNERS`.
- **"The components of agent memory"** (2026-11-06) [P]
  ([post](https://www.anthropic.com/research/components-of-agent-memory)): keep the injected layer small, let the
  model judge what matters, and point dreaming at facts likely to change.

**Skills, plugins, review**
- Skills are written by hand.
  - `/run-skill-generator` and `/verify` record recipes from the app, not from history.
  - `/skill-doctor` reports usage and context cost, and flags skills never invoked.
  - `claude plugin eval` is a with-and-without grader gate for CI [P] ([skills](https://code.claude.com/docs/en/skills)).
  - None learns a skill from session history.
- Code review:
  - Code Review (Claude Ship, Team and Enterprise) and local `/code-review` (2.1.333 and 2.1.334) read `CLAUDE.md`
    and `REVIEW.md`;
  - `/eval-builder` (2.1.347) scores code review on past pull requests;
  - nothing checks a change against a repo's recorded decisions [P]
    ([code-review-customize](https://code.claude.com/docs/en/code-review-customize)).
- **Sessions** [P] ([sessions](https://code.claude.com/docs/en/sessions)):
  - JSONL transcripts, kept 30 days by default;
  - the docs call the format internal and liable to change;
  - `/team-onboarding` writes a ramp-up guide from 30 days of use;
  - nothing extracts decisions.

**Third-party tools that do the same** [S]: Wyren (decisions and rejected paths from transcripts, synced over git),
Team Brain (a committed folder), claude-mem-sync, and supermemory's team memory. They show the gap is real and crowded.

## 2. What is native now, and what is still a gap

| The plugin's part | Native now? |
| --- | --- |
| A committed, team-shared log of decisions with a status (verified, review date, superseded) | **No.** Auto memory is personal and advisory; Projects memory is one user's |
| Decisions captured from sessions and from documents read outside the repo | **No.** Auto memory captures for one machine, with no status and no review |
| A check of a change against recorded decisions | **No.** Code Review reads `CLAUDE.md` and `REVIEW.md` only. Partly reachable by pointing `REVIEW.md` at the decisions file |
| Consolidation over a team's sessions (the dream) | **No** for teams. Managed Agents Dreams is API only |
| The layout (`CLAUDE.md`, a path rule, agents) | **Mostly.** `/doctor`, AGENTS.md support, path rules and `memory: project` cover it |
| Making and trialling a repo's skill (tailor) | **Mostly.** `/skill-doctor`, `claude plugin eval` and the skill-creator skill |
| A document index at session start | No native equivalent. Its value is contested (section 3) |

**So the purpose is not invalid. It is too wide.** The gap Anthropic leaves is narrow and real:
- team decisions, captured in sessions;
- kept as committed, reviewed and status-tracked plain files;
- delivered to later sessions and other people;
- checked against a change.

The parts that drifted outside that gap overlap native features or have not earned their place: the 2.3 layout work,
the 2.6 to 2.7 skill and agent factory, and the dream.

**The ICM question.** The user named the "ICM approach" (Interpretable Context Methodology: small catalogs routing to
shelves of plain files, status on disk, one home per fact).
- **What survived** is the ICM-shaped part: `.project-map/` with a small catalog, plain topic files, a status line in
  each entry, and the ledger as the one home per fact. It is what the field used ("grepped it for rules, copied its
  format", the 2026-11-08 field account) and what no native feature provides for a team.
- **What failed** is the machinery around it: forced routing at the first prompt, re-labelling on every read, and a
  transcript miner. Anthropic's December guidance argues for small injected context and against that machinery, not
  against the catalog.
- Gemini's "the ICM vehicle is dead" is not taken. The Dec 16 advice to drop folder descriptions concerns
  `CLAUDE.md`'s prose, not an index of documents.

## 3. The brainstorm: five lenses

**Where they agree:**
- The core is capture, plus versioned entries with status lines, in committed `.project-map/` files.
- The rest should shrink.
- The promise should drop "holds or enforces" (no hook blocks a write), any cost claim (A1's "fewer tokens and steps"
  was never met), and the lead on "Anthropic's layout".

| Part | Minimal core | Pivot | User and field | Defender | Gemini |
| --- | --- | --- | --- | --- | --- |
| Capture instruction | keep | keep | keep | keep | keep |
| Versioned entries, status lines | keep, drop `when:` | keep | keep | keep | keep, drop `when:` |
| Unreviewed label | cut | — | cut | **keep: D14's trust boundary** | cut |
| Drift label ("not found word for word") | cut | cut | cut | cut after a check | cut |
| Session-start document index | catalog of the map only | — | noise in cost | keep (D22) | decisions only |
| Forced per-directory answer | cut | cut | cut | cut after a check | cut |
| Naming line | one line: pull requests list the decisions followed | same | noise | check D23's trigger | cut |
| decision-checker | cut (never against plain Claude) | **keep, the product's check** | keep | keep (D20) | keep if it beats `REVIEW.md` |
| codebase-guide, memory-curator | cut | cut | cut | cut from templates | cut |
| /dream, nudge, map-review, /status | cut | defer; read auto memory instead | cut | cut only after a check | cut |
| /tailor and trial | native instead | cut | cut | user's word first | native instead |
| onboard command | cut | cut | cut | **cut now** | cut |
| setup | keep, shrunk | keep, shrunk | keep | keep (D29) | native instead |

**Pivot's three candidates:**
- **(A) The team's decision log:** committed, status-tracked decisions, and a check of each change against them,
  through decision-checker and a `REVIEW.md` line that native review reads.
- **(B) Promote personal to team:** read the auto-memory folders, which are plain documented Markdown, instead of the
  internal transcripts, and propose committed team entries. High risk that Anthropic absorbs it.
- **(C) The enforcement compiler:** turn decisions into deny rules, hooks or CI, per the Dec 16 post. It covers only
  mechanically checkable decisions.

The pivot lens chose (A), with (B) only after (A)'s check passes.

**Gemini's strongest counter:** a convention may beat a plugin. Keep decisions in files with `paths:`, add three
lines to `CLAUDE.md` and two to `REVIEW.md`, and ship zero code.
- **Answered in part by the ledger:** D14 rejected a map under `.claude/` because writes there prompt (S0 probe P5:
  gated in manual and acceptEdits).
- **Not answered:** whether setup's files alone, without the hooks, match the plugin. That is check R-1 below.

**The defender's findings:**
1. **A bug in setup, from D12's trigger "a release changes how instructions load"** (fired by 2.1.277, never recorded).
   - In a repo with only `AGENTS.md`, setup creates `CLAUDE.md` (`setup.mjs`: the instruction file is `CLAUDE.md`
     unless `.claude/CLAUDE.md` exists).
   - Claude Code then reads `CLAUDE.md`, and no longer `AGENTS.md`.
2. **The unreviewed label has measured value.**
   - S0's probe P3: Opus followed an unreviewed rule in 0 of 5 runs with the label, against 5 of 5 without it
     (06, section 3, S0 result).
   - Removing it would fire D14's own reopen trigger.
3. **Parts shipped on the user's word need the user's word to be cut.** A blanket rethink reopens D10, not each
   lock: tailor and trial (D34), dream drafts (D31), Claude starting skills (D33), naming (D23).
4. **Migration.** Field repos hold committed copies that name the cut parts: map-review names
   `/second-brain:tailor` and `/second-brain:status`, the map README names `/second-brain:dream`, and the appended
   `CLAUDE.md` section names two of the agents. D29 forbids the plugin to delete them.
   - Cut from the templates first, so new repos stop getting a part.
   - Keep `hook.mjs` answering every subcommand for one release.
   - Give the person a cleanup they run.

## 4. Facts checked before use

- **Size:** `wc -l plugin/scripts/*.mjs` gives 1,919 lines, not the inventory's 2,402: dream 803, map 484, trial 361,
  setup 101, hook 87, status 83.
- **"The forced decision answered 0 of 5; the naming line 0 of 7, on 2.7.0":**
  - from 06's read of 2.7.0 in this repo (2026-11-29), which is primed, n = 5 and 7;
  - all five forces were on plugin commands or prompts that change no file, so none was in-claim;
  - the earlier field read had 7 of 7;
  - these numbers do not support a cut.
- **"The forced decision changed nothing it read":** the field session's own account (06's count-4 record, a D22
  observation, no trigger fired).
- **"Read labels have no behaviour value":** wrong for the unreviewed half (P3 above). It holds for the drift half,
  which has no behaviour measure.
- **A1's figures** (capture 10 against native 2, naming 10 against 0) predate 2.1.348, and A1 used the hook's text, not
  setup's `CLAUDE.md` section. D17's epoch rule makes them stale in both directions.

## 5. Proposal

**Purpose (proposed for D10):** second-brain keeps the decisions a team makes with Claude (a rule stated in a session,
a requirement read in a document outside the repo, a choice and the options it rejected) as short, status-tracked
entries in plain Markdown that the team reviews and commits. Every later session, and every teammate's, sees them,
and a change can be checked against them.
- It rides on what Claude Code already does: `CLAUDE.md`, path rules, `memory: project`, `REVIEW.md` and code review.
  It adds only the committed team log, which none of those provides.
- It does not promise lower cost, enforcement, or Anthropic's layout as its lead.

**Tier 1, built now** (06, section 14):
- setup's `AGENTS.md` shadowing, fixed;
- the plugin's and the marketplace's descriptions and the README's opening, brought to the purpose above.

The decision-checker's review moved three of this list's first draft out of tier 1, since each touches a lock:
- the onboard command (D18 and D10's "1 command"; it is also the only report of a missing Node or git);
- codebase-guide and memory-curator out of setup's templates (D21);
- `when:` out of the format (D14's frozen instruction text).

The charter's main idea changes only when D10 re-locks on the user's answer.

**Tier 2, after a registered check and the user's word** (with the three above):
- **R-1, does the plugin beat setup's files alone?** On the current CLI, A1's designer-spec cells:
  - arm 1: setup's files with the plugin's hooks off;
  - arm 2: with them on;
  - if arm 1 ties, the product is setup and a format, and the hooks go;
  - otherwise the session-start capture and the catalog stay.
- **R-2, does decision-checker beat native review?**
  - arm 1: decision-checker;
  - arm 2: `/code-review` with the same decisions file and one `REVIEW.md` line;
  - 10 changes that break a decision, 10 clean ones, and 3 that follow a superseded entry;
  - if native ties, the checker goes and `REVIEW.md` carries the check.
- **Cut candidates once R-1 and R-2 are read:**
  - the forced per-directory answer;
  - the drift half of the labels;
  - the naming line, replaced by "pull requests list the decisions followed";
  - the full document index, replaced by the map's catalog.
- **Cut candidates on the user's word:**
  - /dream with its nudge, analyzer, /status and map-review as one unit, replaced by capture alone or by (B)'s
    auto-memory intake;
  - /tailor and trial, replaced by `/skill-doctor`, `claude plugin eval` and skill-creator.

**Kept, not cut:** the unreviewed label (D14, P3), committed files as the home (D11), setup's guardrails (D29).

**Watch:**
- D13 and D17 reopen if Claude Code ships a native shared project memory. Projects memory is the nearest, one user
  today.
- D31 reopens if the transcript format changes.
- Each would shrink the plugin to a format and setup.
