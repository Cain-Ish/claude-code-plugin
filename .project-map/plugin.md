---
name: plugin
description: What the plugin is, what it does and what it leaves out. Read it before changing anything in plugin/, or proposing a new part.
---
# Plugin

### what the plugin costs its users, and how well it works
> the cost and performance are important that anything else. We cannot make plug-in to be working badly

- id: cost-and-performance-first
- source: the user (the measured rule is keep-or-kill, the limit cost-limit-10), 2026-12-28
- verified: 2026-12-28 stated by the user

### which parts stay
> A part of the plugin stays only if it measurably beats plain Claude Code on its task, at a token cost the user accepts. A tie means it goes, unless the user keeps it against its result; the ledger then says so. A new part is first compared with plain Claude and with its cheaper form, such as one line in `CLAUDE.md`. A part that goes leaves setup's templates first, its hook commands answer with nothing for one release, a release note says how to clean up, and copies in repos are never deleted.

- id: keep-or-kill
- source: the user (the first sentence; the other terms are Claude's, in use since), 2026-12-21
- verified: 2026-12-28 read in the ledger (V2-D37 in docs/v2/DECISIONS.md)

### what the plugin is for
> The plugin keeps the team's decisions, rules and requirements, so that Claude follows them in later sessions and can check a change against them. It is not an orchestrator, a model router, a code reviewer, a security guard, a persona or companion, a transcript archive, or a background process that rewrites knowledge without a reviewable diff.

- id: purpose-team-decisions
- source: the user, 2026-12-23
- verified: 2026-12-28 read in the ledger (V2-D10 in docs/v2/DECISIONS.md)

### which projects it serves
> It works for any project and any stack: no part may depend on one language or framework.

- id: any-stack
- source: the user, 2026-10-20
- verified: 2026-12-28 read in the charter (docs/v2/00-charter.md)

### where a repo's decisions live
> In plain Markdown files committed to that repo, in `.project-map/`, one topic file per area. The commit is the review. Personal memory stays on the person's machine.

- id: map-in-the-repo
- source: the user, 2026-10-20
- verified: 2026-12-28 read in the ledger (V2-D11, V2-D13, V2-D14 in docs/v2/DECISIONS.md)

### what is recorded
> A decision, rule or requirement that later work has to follow, when someone states it or a document from outside the repo sets it. Claude records it by itself, with no approval step before the commit; no hook writes to the map. Not the task itself. Not what a file of the repo already says, unless a person asks for that.

- id: what-is-recorded
- source: the user, 2026-12-26
- verified: 2026-12-28 read in the ledger (V2-D14 in docs/v2/DECISIONS.md)

### an entry
> An entry has the quote, an id, a source ending in a date and a verified line; one that holds until a known date gets a review line. A replaced, narrowed, expired or done one keeps its place and gets a status line under it, which names the new entry if there is one. Session ids, email addresses, absolute paths and names nobody gave stay out. No label is added on a read.

- id: entry-format
- source: the user (the format is in plugin/templates/project-map/README.md), 2026-12-24
- verified: 2026-12-28 read in the ledger (V2-D13, V2-D28, V2-D30 in docs/v2/DECISIONS.md)

### entries from a document
> Before Claude follows an entry that came from a document, it checks that the document still says it; if not, it follows the document.

- id: check-the-document
- source: the user, 2026-12-24
- verified: 2026-12-28 read in the ledger (V2-D16 in docs/v2/DECISIONS.md)

### naming decisions
> Claude names each decision it followed and who or what it came from, once a session, and none that has ended.

- id: name-once
- source: the user, 2026-12-25
- verified: 2026-12-28 read in the ledger (V2-D23 in docs/v2/DECISIONS.md)

### naming who made a decision
> Where session start sends the names of the decisions, its sentence on looking one up ends with: and tell the user once in this session who made it.

- id: name-who-at-lookup
- source: the user's "Yes, try a fix" and "Merge it" (the wording is Claude's proposal; the missed limit below was accepted), 2027-01-01
- verified: 2027-01-01 measured in section 97 of docs/v2/06-first-slice.md: named in 55 of 60 on Sonnet 5.5, 9 of 60 without it. It can name the decision again in a later reply, which name-once rules out: 3 of 20 where the next request was about errors, over the limit of 2 set for it, and 1 of 20 where that touched no decision

### a repo's own documents
> They stay where they are. The plugin converts and indexes none of them, and keeps no inventory of the code; both are left to Claude's own search, and nothing is claimed for a rule that only such a document holds. A rule that must hold goes in the map, `CLAUDE.md` or `.claude/rules/`, put there by a person or on their word.

- id: documents-stay
- source: the user, 2026-12-23
- verified: 2026-12-28 read in the ledger (V2-D15, V2-D21, V2-D22 in docs/v2/DECISIONS.md)

### checking a change
> The check against the decisions runs only when a person asks for it, through the `check-decisions` skill and its `decision-checker` agent. It stays on the user's word of 2026-12-26, though it only tied with asking Claude plainly.

- id: check-on-request
- source: the user, 2026-12-24
- verified: 2026-12-28 read in the ledger (V2-D20 in docs/v2/DECISIONS.md)

### setup
> Setup never overwrites a person's text, deletes no file and never commits. On the person's yes, Claude splits a long, committed decisions file by area, and deletes the old one once a script shows that every entry has moved. It creates what is missing. It changes an existing file only where git shows it committed and unchanged, and there only adds its own text or replaces an earlier release's; the one exception is an empty "Check your work" line, filled or deleted in any state. Anything else it shows to the person. A release that changes a shipped text gives setup a way to replace the old one.

- id: setup-never-overwrites
- source: the user, 2026-11-23
- verified: 2026-12-28 read in the ledger (V2-D29, V2-D14 in docs/v2/DECISIONS.md); the split added the same day, on the user's "build the cost fix"

### what runs by itself
> One hook event, `SessionStart`, on Node 20 or later. It makes no model or network call and starts no other program. Over an empty Node process it adds at most 100 ms (p95): at one session on every CI system, and at 8 at once on the reference machine when quiet (CPU at most 10%, empty Node's p95 at most 100 ms). The second is measured before each release that changes what session start reads or runs.

- id: one-hook
- source: the user (the time budget of 2026-10-27; the rest since), 2026-12-24
- verified: 2026-12-28 read in the ledger (V2-D18 in docs/v2/DECISIONS.md)

### how the hook is started
> Release it with the faster start

- id: no-shell-before-node
- source: the user (so `hooks.json` names `node` with `args` and no shell, which needs Claude Code 2.1.139; without Node, Claude Code reports its own error), 2027-01-01
- verified: 2027-01-01 measured here on Windows: 66 ms in place of 100 (docs/v2/06-first-slice.md, section 96)

### how Claude finds a decision
> Session start lists the topic files that hold a decision, with their descriptions, so that Claude reads the ones that fit together with the code and looks nowhere when none does. Nothing else of the map, and none of the repo's documents, is sent.

- id: list-at-session-start
- source: the user's "build the cost fix", 2026-12-28
- status: narrowed 2026-12-31 by names-at-session-start: it holds where not even the names of the decisions fit
- verified: 2026-12-28 measured in section 82 of docs/v2/06-first-slice.md (V2-D18, V2-D22 in docs/v2/DECISIONS.md)

### what session start sends of the decisions
> Where all decisions in force fit in 9,500 characters with the plugin's texts, session start sends each as one line, by who made it, with its heading, the remark on its source and its status, so that Claude opens no file. Ended ones are left out. A topic file with any text that is not an entry in the map's format sends the whole repo to the list of files instead, so that no rule is lost without a word.

- id: lines-at-session-start
- source: the user's "Build it" and "Put it in", 2026-12-28
- status: narrowed 2026-12-31 by names-at-session-start: it holds up to 4,500 characters, and what does not fit gets names first, not the list of files
- verified: 2026-12-28 measured in section 84 of docs/v2/06-first-slice.md, where one bar was missed, and a repeat did not confirm the miss

### recording what is said in passing
> Session start ends its text on the decisions with: when the user states a decision or rule, even in passing, record it before you finish.

- id: record-in-passing
- source: Claude's proposal, on the user's "Finish the rest", 2027-01-01
- verified: 2027-01-01 measured in section 95 of docs/v2/06-first-slice.md: recorded in 36 of 40 on Sonnet 5.5, 1 of 20 without the sentence; stronger words in `CLAUDE.md` did not help

### the names of the decisions at session start
> Where the decisions as lines take over 4,500 characters with the plugin's texts, or a topic file holds other text, session start sends the names of those in force by file, within 9,500 characters: the heading up to its first `: `, for Claude to search the file for. A file with other text stands there with its description and the remark that its decisions are not named, and a proposed or replaced one, or one that is done or expired in part, with the remark to see its status, so that nothing is lost without a word.

- id: names-at-session-start
- source: the user's "Lower the costs" and "Accept it" (how is Claude's proposal), 2026-12-31
- verified: 2026-12-31 measured in section 90 of docs/v2/06-first-slice.md; it gives up a decision whose name shares no word with the request (followed in 12 and 14 of 20)

### which checkout session start reads
> Session start reads the checkout that holds the hook input's `cwd`, where it belongs to the same repository as `CLAUDE_PROJECT_DIR`; else the latter's.

- id: checkout-by-cwd
- source: the user's "fix the worktree bug", 2026-12-30
- verified: 2026-12-30 run live in a worktree entered mid-session (docs/v2/06-first-slice.md, section 87)

### reviewing the map
> A review of the map, and of drafts that old versions left, follows the section in the map's README, and changes nothing before the person's answer.

- id: review-waits-for-yes
- source: the user, 2026-12-23
- verified: 2026-12-28 read in the ledger (V2-D33, V2-D34 in docs/v2/DECISIONS.md)

### text that has to arrive
> A channel carries the plugin's text only where a test showed that it arrives. Session start's text does not reach a subagent.

- id: only-proven-channels
- source: settled by a test, 2026-10-20
- verified: 2026-12-28 read in the ledger (V2-D12 in docs/v2/DECISIONS.md)

### names
> The plugin is `team-decisions`. The marketplace stays `second-brain`: a rename there does not carry over, so every install would have to be made again by hand. `renames` stays in `marketplace.json`, since old installs move by it.

- id: plugin-name
- source: the user, 2026-12-25
- verified: 2026-12-28 read in the ledger (V2-D39, V2-D25 in docs/v2/DECISIONS.md)

### what the installed plugin can rely on
> we will use plugin in different repos so they wont have access to anything that installed plugin do not contain

- id: plugin-is-self-contained
- source: the user, 2026-11-27
- verified: 2026-11-27 stated by the user

### making and testing agents and skills
> Remove the trial and tailor, then continue with item 5

- id: tailor-removed
- source: the user (after D37 item 4b's result; the record is V2-D34 in docs/v2/DECISIONS.md), 2026-12-22
- verified: 2026-12-22 stated by the user

### making agents and skills
> Remove the making steps, then continue with 4b

- id: tailor-only-tests
- source: the user (on tailor, after D37 item 4a's result; the record is V2-D34 in docs/v2/DECISIONS.md), 2026-12-22
- status: superseded 2026-12-22 by tailor-removed: nothing
- verified: 2026-12-22 stated by the user

### guidelines for making agents and skills
> agents build should have general guidelines so claude will know how to create best agents based on the research we done and will done to improve that logic. also self-improvement loop need to know it

- id: research-feeds-the-guidelines
- source: the user, 2026-11-27
- status: expired 2026-12-22 by tailor-removed: the plugin holds no guidelines for making or testing agents and skills
- verified: 2026-11-27 stated by the user
