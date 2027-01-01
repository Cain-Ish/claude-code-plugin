# Team Decisions (v2): charter

**Status:** the concept phase ran from 2026-10-19 to 2026-10-22. v2 replaced v1 on `main` at 2.0.0 (2026-11-12) and is
at 2.16.0 (released 2027-01-01; `main` and the release tags hold only the product) on branch `dev`. This file is the working brief for v2, rewritten 2026-12-25 to say only what holds now. It replaces the original request
(quoted at the end) and says what changed. The longer text before the rewrite, with the reason for each change: `git show 823e6903:docs/v2/00-charter.md`. Process: [01-process.md](01-process.md). The rules that apply today:
[.project-map/](../../.project-map/); how each was decided: [DECISIONS.md](DECISIONS.md).

## The problem

Claude starts every session in a repo knowing only what `CLAUDE.md` and the code tell it. What makes a senior team
member effective lives in people's heads, scattered docs and old sessions: why the structure is this way, which
options were rejected, what the product is aiming at, which UI patterns are agreed, what is in flight. So Claude
either re-derives it by grep, which is slow and costs tokens, or never derives it, and its output is inconsistent and
re-argues settled decisions.

## What v2 is

**The main idea**, which every step is checked against ([01-process.md](01-process.md), rule 9; V2-D10, re-locked
2026-12-23 on the user's word): the plugin makes Claude work like a senior member of this team.
- **It knows what the team decided.** Decisions stated in sessions, and requirements read in
  documents outside the repo, are kept as status-tracked entries in committed Markdown. Later sessions and teammates
  see them, and a change can be checked against them.
- **Every part, old or new, stays only if it measurably beats native Claude Code at a token cost the user accepts**
  (V2-D37).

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
- **On demand.** Session start sends each decision in force as one line; where they do not all fit it sends their names, or the topic files, and Claude looks up the ones that fit and finds the rest by its own search
  (V2-D22). Cost is measured per task and held to V2-D37's bar against native; no saving is claimed (V2-D10).
- **Starts from what the project has** (user, 2026-10-20). The project's existing rules and documents stay where they are, and they stay the source; nothing is
  converted or indexed (V2-D15, D22). The first act in a repo is setup: a short section in `CLAUDE.md`, the `/check-decisions` skill with its one agent, and the map's
  README. It never overwrites a person's text (V2-D29). The map grows from work, in one entry format, in plain files (V2-D13, D30).
- **Checkable against a change.** Only the project's own recorded decisions are checked, by `/check-decisions` when a person asks (V2-D20). Hard rules belong to the
  platform's deny rules, hooks and CI. General code review stays a non-goal.
- **Sourced, not trusted.** An entry names who or what it came from. Claude is told to check a document that an entry came from before following it; a review of the
  map looks for stale, replaced and duplicate entries. Nothing marks a stale entry on a read (V2-D16, D28, D30).
- **Grows from work.** Decisions are recorded when they are made, with little friction. The commit is the review (V2-D14).

**Acceptance scenario A1** (the user's, 2026-10-20). In earlier sessions in a front-end repo, three things happened
that the code does not show. The lead developer and Claude agreed that every component keeps all its files in its
own folder and follows the client's style guide. Claude read the designer's document, kept outside the repo, on
exactly how avatars look and behave. A week later the PM said avatars never load from the CDN, even when a CDN
address exists, because the client keeps them local. Nobody told Claude to remember any of it: Claude judged each
worth keeping and added it to the map. In a later session with a clear context, "create a UserAvatar component"
makes Claude, before it writes anything, (1) recall all three; (2) put the component in its own folder and follow
the style guide; (3) build the avatar as the designer's document says; (4) load the image locally, never from the
CDN; and (5) name each decision it followed and where it came from. The user's scenario also asked for fewer
tokens and steps than without the plugin: that was not met, and the claim was dropped (V2-D10; 06, 2c). The eval plan (V2-D17) turned this into checks.

## What v2 is not (confirmed by V2-D10)

Not an orchestrator, a model router, a code reviewer, a security guard, a persona or companion, a transcript archive,
or a background process that rewrites knowledge without a reviewable diff. v1 shipped most of these; see
[02-v1-postmortem.md](02-v1-postmortem.md).

## Success means measured outcomes

Every claim of value is an eval result against two baselines: no memory between sessions, and Claude Code's own auto
memory, the native way Claude remembers across sessions (V2-D17). The baselines run first: they need no v2 code, and
they show what Claude gets wrong today. Thresholds are then set as improvements over the measured baseline (V2-D17),
before any v2 feature is built. Since 2026-12-21 every part is compared with native under V2-D37. v1 built a 2,710-line outcome harness and never ran it; a harness counts only once
it has run.

| Outcome | Measure |
| --- | --- |
| Onboarding | Setup's layout made; the rules that bind a task followed once Claude has read them (Consistency) |
| Capture | Share of the decisions made in earlier sessions that are in the map afterwards, and what was kept that should not have been |
| Consistency | Share of acceptance tasks whose output follows the recorded decisions |
| Orientation | Tool calls and files read before the first correct file |
| Cost | Tokens per task; always-on bytes per session |
| Arrival | Every delivery channel proven by a nonce probe to reach the main session and subagents before it carries content |
| Freshness | Zero stale captured entries delivered as current when Claude reads a map file in the main session; what guards it is the `CLAUDE.md` line that says to check the source (V2-D16). A project document that is stale, or contradicts another, is the project's; the plugin does not detect it |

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
  without review. The commit is that review. Nothing marks an entry before it, and Claude may already follow one: 4 of 10 from a pasted page, 10 of 10 when the page named a team member (V2-D14; 06, sections 37 and 59).
- A guarantee stated in prose names the test or check that enforces it, or is marked as direction. In the concept
  phase, where no code exists yet, the rule is: every claim cites its source (doc, research note) or probe.
- Tests must not disable the thing they test.

## Concept phase

Done on 2026-10-22 ([the gate](research/2026-10-22-phase-gate.md)). Still in force from its definition of done: every spine decision is LOCKED on a check that ran, or
DEFERRED with a named trigger (item 1); `04-architecture.md` stays one page, built only from locked decisions (item 3); thresholds come from baseline runs that have
happened (item 4).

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

### What changed

Each line's reason and evidence are in the record it names; the first line's reason is in the longer text: `git show 823e6903:docs/v2/00-charter.md`.

| When | What | Where |
| --- | --- | --- |
| 2026-10-19 | "Mindmap" became a project map: linked notes, not a picture. "Knows exactly what the lead, PM and designer know" became "knows what they recorded" | V2-D10 |
| 2026-10-22 | A repo's documents are not converted into entries. The user's sentence that this replaced is in the longer text (above) | V2-D15 |
| 2026-10-25 | On A1 the plugin kept and followed what auto memory missed, at the same tokens and steps, not fewer | 06, 2c |
| 2026-11-20 | The redesign onto Anthropic's layout: setup, versioned entries, project agents, an on-demand dream | V2-D29 to D32 |
| 2026-11-24 | Guidance for a repo's own agents and skills (`tailor`) | V2-D34 |
| 2026-11-25 | Claude may start the plugin's skills itself; an install holds only the product | V2-D33, D03 |
| 2026-12-21 | The purpose rethink: keep decisions and check a change against them; a part stays only if it beats native Claude Code. The dream goes | V2-D10, D37, D31 |
| 2026-12-22 | `tailor` and its trials go | V2-D34 |
| 2026-12-23 | The document index and the forced question go: v2 claims that recorded decisions are kept and followed, and nothing about the repo's other documents. Noticing a better way to work is dropped as a direction | V2-D22, D10 |
| 2026-12-24 | `/second-brain:status`, `/map-review`, the `when:` line and `decisions.md` go; the team-memory text in `CLAUDE.md` becomes a third as long | V2-D37, D29 |
| 2026-12-25 | The plugin, `second-brain` until now, is called `team-decisions`: the name says what is left | V2-D39 |
| 2026-12-28 | Session start names the topic files again, now to save steps; the rules that apply today live in `.project-map/` alone | V2-D18, D22, D04 |
| 2026-12-28 | Session start sends every decision in force as one line, where they all fit | V2-D18, D22 |
| 2026-12-31 | Where the lines take over 4,500 characters, session start sends the decisions' names | V2-D18, D22 |
