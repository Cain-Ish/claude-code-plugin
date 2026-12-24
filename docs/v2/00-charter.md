# second-brain v2 — charter

**Status:** the concept phase ran from 2026-10-19 to 2026-10-22. v2 replaced v1 on `main` at 2.0.0 (2026-11-12) and is
at 2.10.0 (released 2026-12-24; `main` and the release tags hold only the product) on branch `v2`. This file is the working brief for v2. It replaces the original request
(quoted at the end) and says what changed and why. Process: [01-process.md](01-process.md). Decisions:
[DECISIONS.md](DECISIONS.md).

## The problem

Claude starts every session in a repo knowing only what `CLAUDE.md` and the code tell it. What makes a senior team
member effective lives in people's heads, scattered docs and old sessions: why the structure is this way, which
options were rejected, what the product is aiming at, which UI patterns are agreed, what is in flight. So Claude
either re-derives it by grep, which is slow and costs tokens, or never derives it, and its output is inconsistent and
re-argues settled decisions.

## What v2 is

**The main idea**, which every step is checked against ([01-process.md](01-process.md), rule 9; V2-D10, re-locked
2026-12-23 on the user's word): second-brain makes Claude work like a senior member of this team.
- **It knows what the team decided.** Decisions stated in sessions, and requirements read in
  documents outside the repo, are kept as status-tracked entries in committed Markdown. Later sessions and teammates
  see them, and a change can be checked against them.
- **Every part, old or new, stays only if it measurably beats native Claude Code at a token cost the user accepts**
  (V2-D37).

*Until 2026-12-21 the main idea read: a plugin that keeps a project map per repo, puts the right part of it in front
of Claude when a task needs it, and holds Claude to it. The bullets below are that brief. Where they claim more than
the main idea above (holding Claude to a rule, a saving in tokens, what people know but never state), the main idea
governs (V2-D10).*

**Any project, any stack** (user, 2026-10-20). v2 is a public plugin on the Claude Code marketplace, for projects in
Java, PHP, C#, TypeScript or any other language, each with its own rules. Claude does the architecture, planning,
coding and review itself. The plugin's job is that, in each of those activities, Claude has and knows where to find
what the project already decided (its concept, end idea, rules and decisions, made at the start or along the way)
whenever it changes or creates a small part, the way the project's creators remember it. No part of v2 may depend on
one language or stack.

- **The project's own knowledge.** The map holds what a project's key people know and the code does not show. Which
  areas matter is per project (V2-D10): the lead developer, PM and designer of a product team (A1); the canon of an
  app built on books or a fictional universe; the brand and audience of a marketing-led product; the engineering
  decisions of a pure development project. Typical content: structure and conventions; goals, scope and priorities;
  design and UX rules; decisions with the rejected options and the reason.
- **On demand, cheap.** Claude always sees a small index and reads a branch of the map only when the task touches
  it. Token cost is a design constraint, measured per task. *Since 2026-12-21 (V2-D10): cost is D37's bar against
  native, not a claimed saving. Since 2026-12-23 no index is sent (V2-D22; 06, section 32): `CLAUDE.md` sends Claude to the map.*
- **Starts from what the project has** (user, 2026-10-20). The project's existing rules and documents (instruction
  files, rule files, docs, skill bodies) stay where they are, and they stay the source. The plugin's first act in a
  repo indexes them, so Claude sees where the project's knowledge lives and reads what binds its task (V2-D22,
  D15). A project with none starts with an empty map: Claude's own search finds what the code has, and the map
  grows from work (user, 2026-10-22; V2-D21). New knowledge enters as entries in one standard format, in plain files
  the index also lists (V2-D13, D14). Since 2.3.0 (user, 2026-11-20), the first act is setup: it creates Anthropic's
  layout (`CLAUDE.md`, a scoped rule, a review skill, three project agents, the team memory). To an instruction file
  or `.gitattributes` that git shows committed and unchanged, it only appends its section or line; a file that is an
  earlier release's template, committed and unchanged, it replaces with the current one (2.5.1); nothing else is
  overwritten (V2-D29). *Since 2026-12-23 the repo's documents are not indexed; Claude finds them by its own search (V2-D22), and setup creates one project agent, decision-checker, and no review skill: the map's README says how to review it (V2-D29).* Entries are versioned in topic files (V2-D30), and a dream run on demand proposes what was missed (V2-D31).
- **Followed, not only shown** (user, 2026-10-20). Claude is held to the rules that bind its task, not merely given
  them; V2-D20 decides how. Only the project's own rules in the map are enforced: general code review stays a
  non-goal. *Since 2026-12-21 (V2-D10): "checkable against a change". The `CLAUDE.md` lines and the decision-checker carry it;
  hard rules belong to the platform's deny rules, hooks and CI.*
- **Checked, not trusted.** A claim points at the code or doc it describes and is checked before use. Stale
  knowledge is flagged, never delivered as current. *Since 2026-12-23 (V2-D16): a changed source gets no flag on a read;
  a `CLAUDE.md` line asks Claude to check it, and a review of the map looks for it. Nor does a replaced entry or a passed review date (V2-D28, V2-D30): the entry's own lines say it.*
- **Grows from work.** Decisions and lessons are recorded when they are made, with little friction.

**Acceptance scenario A1** (the user's, 2026-10-20). In earlier sessions in a front-end repo, three things happened
that the code does not show. The lead developer and Claude agreed that every component keeps all its files in its
own folder and follows the client's style guide. Claude read the designer's document, kept outside the repo, on
exactly how avatars look and behave. A week later the PM said avatars never load from the CDN, even when a CDN
address exists, because the client keeps them local. Nobody told Claude to remember any of it: Claude judged each
worth keeping and added it to the map. In a later session with a clear context, "create a UserAvatar component"
makes Claude, before it writes anything, (1) recall all three; (2) put the component in its own folder and follow
the style guide; (3) build the avatar as the designer's document says; (4) load the image locally, never from the
CDN; and (5) name each decision it followed and where it came from. It spends fewer tokens and steps than the same
task without the plugin. The eval plan (V2-D17) turns this into checks. *Since 2026-12-21 (V2-D10), the claim of
fewer tokens and steps is dropped: on A1, v2 showed no gain in orientation or cost (06, 2c).*

## What v2 is not (confirmed by V2-D10)

Not an orchestrator, a model router, a code reviewer, a security guard, a persona or companion, a transcript archive,
or a background process that rewrites knowledge without a reviewable diff. v1 shipped most of these; see
[02-v1-postmortem.md](02-v1-postmortem.md).

## Success means measured outcomes

Every claim of value is an eval result against two baselines: no memory between sessions, and Claude Code's own auto
memory, the native way Claude remembers across sessions (V2-D17). The baselines run first: they need no v2 code, and
they show what Claude gets wrong today. Thresholds are then set as improvements over the measured baseline (V2-D17),
before any v2 feature is built. v1 built a 2,710-line outcome harness and never ran it; a harness counts only once
it has run.

| Outcome | Measure |
| --- | --- |
| Onboarding | Setup's layout made (every document listed in the index, until 2026-12-23); the rules that bind a task followed once Claude has read them (Consistency) |
| Capture | Share of the decisions made in earlier sessions that are in the map afterwards, and what was kept that should not have been |
| Consistency | Share of acceptance tasks whose output follows the recorded decisions |
| Orientation | Tool calls and files read before the first correct file |
| Cost | Tokens per task; always-on bytes per session |
| Arrival | Every delivery channel proven by a nonce probe to reach the main session and subagents before it carries content |
| Freshness | Zero stale captured entries delivered as current when Claude reads a map file in the main session (V2-D16, until 2026-12-23 the re-find on that read, since then the `CLAUDE.md` line that says to check the source: 06 section 29). A project document that is stale, or contradicts another, is the project's; the plugin does not detect it (2026-10-22) |

**Test bed** (user, 2026-10-20). v1's own repo, P1 and P2 (two private repos, published here as numbers only) are
tested as one combined example, each from a scratch clone. They hold three shapes of existing knowledge: no
`CLAUDE.md`, with the rules in project-knowledge skills, concept documents and a store outside the repo (v1);
path-scoped rule files, a large root file and post-write hooks (P1); large prose documents with validators and nothing
path-scoped (P2). End projects will have other rules and shapes, so nothing is fitted to these three: each check says
which part of its result depends on one repo's shape or one language. The test bed covers shell, TypeScript and C#;
Java, PHP, Python and the rest are not in it.

## Constraints carried over from v1

- Runs on Windows (Git Bash), macOS and Linux.
- No heavy native dependencies.
- Untrusted text (transcripts, web pages, tool output) is data, never instructions, and does not enter the map
  without review. *Since 2026-12-23 (V2-D14): the commit is that review. Nothing marks an entry before it, and Claude may already follow one: 4 of 10 from a pasted page (06, section 37).*
- A guarantee stated in prose names the test or check that enforces it, or is marked as direction. In the concept
  phase, where no code exists yet, the rule is: every claim cites its source (doc, research note) or probe.
- Tests must not disable the thing they test.

## Concept phase: deliverables and definition of done

The concept phase is done when these exist on branch `v2`:

1. `DECISIONS.md`: every spine decision LOCKED, or DEFERRED with a named trigger. Each lock is backed by a check
   that ran when the decision was made.
2. `02-v1-postmortem.md`: v1's root causes, each turned into a checkable v2 rule.
3. `04-architecture.md`: a one-page architecture built only from locked decisions. (The vision lives in this
   charter and the open questions in `DECISIONS.md`; no separate vision document.)
4. `05-eval-plan.md`: acceptance tasks, arms, and thresholds set from baseline runs that have actually happened.
   The harness stays small, and it is the first thing built; the walking skeleton follows and is measured by it.
5. `06-first-slice.md`: a walking-skeleton plan with a surface budget (maximum hooks, skills, tools, scripts).
6. One devils-advocate review of the whole concept, with every surviving finding fixed or accepted on record.

Nothing is implemented in this phase except throwaway probes under `docs/v2/probes/`.

## Original request (2026-10-19, spelling corrected)

> Cut the current claude-code-plugin version as v1 on GitHub and start creating, based on our mistakes and
> solutions, a new v2. Prepare GitHub so v2 is added as "in development" and we can work on it from scratch. Read
> our concept and think deeply about where we made mistakes in v1, then use
> https://github.com/FlorianBruniaux/claude-code-ultimate-guide as additional knowledge, and think about how to make
> a second-brain plugin that expands Claude's existing memory and creates a mindmap of each project Claude works in,
> so every session in each repo (for example repo A) knows exactly what the senior lead developer, PM, UI designer
> and other important people know. If I ask Claude to create a component, it knows from that mindmap what we have
> now, how we decided to structure it, and our previous decisions that can affect the current request, and it can
> find, understand and use them with the best performance and token savings we can achieve. For now we only create
> the draft and concept for v2, to cover all decisions before implementing. Use all plugins, skills and agents as
> needed; you may change this prompt for a better approach to the end product. Make a decision logic that verifies
> each decision during the process, not at the end, and does not re-verify it over and over. If something is not
> right after 3-4 runs, we go back and think about it again. Think about how we should prepare to start, how to
> track and save our research and concept, and what we expect at the end that will let us create the plugin.

### What changed and why

- **"Mindmap" became a project map.** It is a navigable index plus linked notes, not a picture: the
  token-cheap form of a mindmap. "Mindmap" stays the user-facing word.
- **"Knows exactly what the lead, PM and designer know" became "knows what they recorded or what can be derived from
  the repo, and says when it does not know".** Tacit knowledge has to be captured somewhere before any tool can
  deliver it.
- **Added:** acceptance scenario A1, measured success criteria, explicit non-goals, a definition of done for the
  concept phase, and probe-before-decide (01-process.md).
- **Onboarding no longer converts (2026-10-22, V2-D15 re-locked under the user's instruction to settle decisions by
  rethinking).** The user's sentence of 2026-10-20 read: "The plugin's first act in a repo turns the project's
  existing rules and documents ... into the map's one standard format, each entry anchored to its source ... From
  then on that format is what is delivered and enforced." Under the route that worked (V2-D22), Claude reads the
  documents themselves. Under the user's scope, the converted form came to 0.91 of the documents' bytes, so it saved
  nothing.
- **"Fewer tokens and steps" measured (2026-10-25, build step 2c).** On A1, the plugin kept and followed decisions
  that native auto memory missed (the designer's spec: kept 10 of 10 against 2, followed 10 against 0), and reached a
  second person. It cost the same tokens and steps as native, not fewer. D22 priced this when it chose reading the
  documents, and capped it by the no-worse ceiling, which held. The acceptance sentence "It spends fewer tokens and
  steps" is therefore not met on A1.
- **The first slice claims change and plan tasks (2026-10-25, V2-D22 re-locked).** On A2's questions about a
  project ("investigation" tasks), the document index did not lead Claude to the answer, and native does not reach it
  either. So v2's first slice claims the work of changing, creating and planning a part, where the route made Claude
  follow rules native misses. Questions are left to ordinary search for now. This was settled by rethink and a second
  opinion under the user's standing instruction, and is open to their override.
- **The claim covers changes named at an epoch's start (2026-10-26, V2-D22 re-locked by the user's choice).**
  - When a session opens on a symptom and the change comes later, or a second task follows a compaction, Claude's
    reading follows the prompt it had at the start. On P2, a rule was then missed in 4 of 5 runs.
  - A gate at each first write and a search for each document's scope were tried and failed their checks. The gate
    also cost about half again per run.
  - The user chose to name these cases as weaknesses rather than grow the plugin.
- **The claim is the map's, not the documents' (2026-12-23, V2-D22 reopened on the user's word).** The index, its catalog and the forced question are removed (06,
  sections 30 and 32), and with them the route the two entries above rest on. A rule in the map was followed in 20 of 20 with nothing listed; one that only a
  repo document holds in 3 of 20, against 12 with the index. So v2 claims that recorded decisions are kept and followed, and nothing about the repo's other
  documents.
- **"Verify each decision during the process, 3-4 runs then rethink"** became the decision record, the
  pre-registered check and the three-strike rule in 01-process.md.
- **The redesign onto Anthropic's layout (2026-11-20, the user's decision).** After the research of that day
  ([research/2026-11-20-anthropic-memory-and-dreaming.md](research/2026-11-20-anthropic-memory-and-dreaming.md)):
  - a setup command creates Anthropic's layout in a repo, with project agents that use Claude Code's
    `memory: project`;
  - map entries become versioned, so stale memory is told from current;
  - an on-demand dream over this repo's past sessions proposes improvements as uncommitted edits;
  - the plugin tracks when a dream is due.

  The non-goals stand:
  - the dream runs only on demand and leaves a reviewable diff;
  - it keeps no transcript copy;
  - the agents are task agents;
  - the decision-checker checks only the project's own recorded decisions.

  Plan and checks: 06, section 3. Decisions: D29-D32, and the reopens of 2026-11-20.
- **Agents and skills made for one repo (2026-11-24, the user's word).** The user asked for "full guidelines in
  plugins so it will be used in other repos to create dedicated and correctly made agents and other skills per repo
  with self-evaluate and self-improve loop"
  ([research/2026-11-24-repo-agents-and-skills.md](research/2026-11-24-repo-agents-and-skills.md)).
  - **Making guidance is added by the user's decision, against the measured result.** In two outcome checks (06,
    7a), a procedure told once and kept in the map, and a skill Claude made with no guidelines, each did the held-out
    tasks in 6 of 6. The user chose to ship the making steps anyway.
  - **What `tailor` does,** if 7a's last checks pass:
    - it makes or tests one agent, skill or path rule for the repo;
    - a made artifact starts from a gap and stays a draft;
    - a test runs it against a run without it, in a scratch copy;
    - `map-review` runs the test before promoting an agent or skill draft.
  - **The making half is removed (2026-12-22, the user's word),** after D37 item 4a: plain Claude's skills were right in 9 of
    10. `tailor` only tests (06, section 25), until item 4b.
  - **The testing half too (2026-12-22, the user's word),** after item 4b: plain Claude judged 9 skills of 10 right. The plugin holds no
    `tailor` and starts no Claude Code session (06, section 27). It guides the repo's own agents and skills only by the
    map README's placement table and its sentence on drafts (06, section 44).
  - **Improving from sessions is D35's question.**

  The non-goals stand:
  - made agents are task agents, not personas or orchestrators;
  - the trial's nested sessions only test an artifact in a copy, and never do the user's work;
  - nothing is promoted or committed without a person.

  Plan and checks: 06, section 7; the trial as a script, 06 section 8, 8e. Decisions: D34 (locked on (T), 2026-11-25);
  D10 and D18 re-locked with the built surface (2026-11-26).
- **Claude may start the plugin's skills (2026-11-25, the user's word).** "claude cannot use commands like dream byself
  so it lock the automation. we need to make it, and other skills and commands, usable by claude too."
  - **What changes:**
    - The dream no longer runs only when typed: Claude starts it when told one is due, after the person's current
      task, or when asked.
    - The other skills (setup; status, tailor and map-review while they were here) are Claude's to start too.
    - The dream's skill drafts are no longer user-only.
    - An install downloads only the product, not the whole repo (the user's "do not expose all repo"; D03).
  - **The non-goals stand:**
    - a dream runs in a session, in view;
    - it leaves a reviewable diff, and its proposals count only after review;
    - it keeps no transcript copy.

  Plan and checks: 06, section 8, 8l, 8m and 8n. Decisions: D31, D32 and D33 reopened, D18 and D03 reopened.
- **The purpose rethink (2026-12-21, the user's word).** "We need to rethink purpose of the plugin": Anthropic's newest
  features and what had shipped could make the second-brain approach invalid. The research found the purpose too wide,
  not invalid ([research/2026-12-21-purpose-rethink.md](research/2026-12-21-purpose-rethink.md)).
  - **What changes:**
    - The main idea is now: Claude works like a senior member of this team. It knows what the team decided (the
      core, shipped), and it notices when the work could be done a better way (the direction: the dream and tailor
      ship its offline form; an in-session form enters only through V2-D38). Both went on 2026-12-21 and 2026-12-22
      (V2-D37, items 1 and 4), so no form of it ships now. *The user dropped the direction on 2026-12-23 (V2-D10).*
    - Every part, old or new, stays only if it measurably beats native Claude Code at a token cost the user accepts
      (V2-D37). Until its comparison, a shipped part stands.
    - "Followed, not only shown" becomes "checkable against a change". The claim of fewer tokens and steps is
      dropped.
  - **What stands:** the non-goals, committed files (D11), the trust boundary (D14), D20's choice and setup's
    guardrails (D29).

  Plan and checks: 06, section 14. Decisions: D10 reopened and re-locked, D37 locked, D38 opened.
