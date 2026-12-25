# second-brain v2

A Claude Code plugin that keeps the decisions your team makes with Claude where every later session, and every
teammate's, finds them. When someone states a rule in a session, or Claude reads a requirement in a document kept
outside the repo, Claude records it as a short entry in `.project-map/`: plain Markdown with its source, its date and
its status, which you review and commit like code. An entry that a later decision replaces is marked, not deleted.
`/check-decisions` checks your uncommitted change against the entries, and the `decision-checker` agent checks a plan.
Claude Code's own auto memory stays on one machine and is advisory; these entries are the team's, in git.

These are instructions Claude follows, not locks: no hook blocks a write. Keeping decisions saves no tokens; it costs some:
see What was measured.

`/second-brain:setup` adds what this needs to a repo: a short `CLAUDE.md`,
`/check-decisions` with the project agent it runs, and `.project-map/`.

**Status:** `2.12.0` is the latest release; From 2.10.1 says what it changes and what to do. Work goes on in branch `v2`.
- It has been tested in live Claude Code sessions on Windows only.
- On macOS and Linux, only its self-test has run, in CI. Windows and macOS are the targets; Linux is skipped for now.

## What it does

- **`/second-brain:setup`** creates what is missing and never commits. It also updates a file that is an earlier
  version's template, committed and unchanged, so nothing of yours is in it; a file you changed is kept, and Claude
  offers to add the template's new lines (not for `CLAUDE.md` or a topic file). In a committed, unchanged `CLAUDE.md` it replaces an
  earlier version's own texts and keeps every other line. It sets up:
  - `CLAUDE.md`, under 200 lines, pointing to the team memory. If you already have one (`CLAUDE.md` or
    `.claude/CLAUDE.md`), it adds a short section at its end when git shows that file committed and unchanged, and
    otherwise gives you the section to add. If the repo has only an `AGENTS.md`, the `CLAUDE.md` it creates starts
    with `@AGENTS.md`: Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`, so the import keeps it read.
    Beside a `CLAUDE.md` you already have, setup writes no import; it offers you the line when neither file mentions
    the other. If you reword one of the plugin's instructions in your `CLAUDE.md`, setup keeps your wording and says
    so, as long as its opening words are still there.
    The section holds four instructions: keep decisions in the map, check that the document an entry came from still says it,
    name the decisions followed, and offer you a check for a rule that a tool can enforce. Claude is told not to add a check unasked. A teammate without the plugin gets the four instructions too (V2-D37, items 2, 5 and 13). Setup adds
    each one that a file with the section lacks, on the same terms.
  - `.claude/skills/check-decisions/`: `/check-decisions` hands your uncommitted diff to the `decision-checker` agent.
    Claude also runs it when you ask, in your own words, whether a change fits the team's decisions. It is no longer told to run it by itself.
  - `.claude/agents/decision-checker.md`, a project agent with `memory: project`, which checks a change or plan against
    the recorded decisions.
  - `.project-map/README.md`: the entry format, and how Claude reviews the map when you ask.

  It warns when Claude Code's auto memory is off, since the agent's memory then does nothing. Its report names the
  branch it wrote on and any uncommitted work that was already there, lists the files you kept that differ from this
  version's templates because you changed them (Claude offers their new lines), and says where the agent keeps its
  notes.
- **At session start**, and again after `/clear`, a resume, a fork or a compaction, Claude gets
  each of the four instructions setup writes that neither `CLAUDE.md` nor `.claude/CLAUDE.md` holds: nothing, once
  they are there. When the first of them is missing and the repo has no `.project-map/README.md`, it gets the entry format too. It is not shown a list of the repo's documents: see From 2.8.1.

  At session start and after `/clear`, not after a resume or a compaction, you see these lines when they apply:
  - *waiting for review:* drafts, and entries marked `- proposed: dream`;
  - two lines that only 2.7.0's leftovers can cause: see From 2.7.

  When git is not on your `PATH`, a line says so at every start. On a Mac without the Command Line Tools it does not: a placeholder named `git` is there.

  Claude's first start of `/second-brain:setup` asks your permission; to allow it in advance, add
  `Skill(second-brain:setup)` to your settings.
- **When someone states a decision or rule in passing**, or Claude reads a document of requirements from outside the repo, Claude is told
  to add it to the topic file in `.project-map/` that covers its area, or to start one with `name` and `description`
  front matter (an older `captured.md` stays valid). Each entry is versioned:
  - `id`: a short slug other entries can point to;
  - `source`: who stated it or which document, ending with the date;
  - `verified`: when and how it was last confirmed;
  - optionally `review`: a date by which it should be checked again.

  The map's README tells Claude, when a new decision replaces, narrows or ends an entry, to keep the old one and add
  `- status: <superseded|narrowed|expired|done> <date> by <the new entry's id>: <what still holds>`.

  The versions themselves are git's: an entry is reviewed once its file is committed with it.
- **No hook runs when Claude reads the map.** Claude sees the file as it is, its `status`, `review` and `proposed` lines
  included. Nothing marks an entry that is not yet committed: see Review is the commit.
- **Before it follows an entry that came from a document**, Claude is told, in `CLAUDE.md`, to check that the document still says it, and to
  follow the document if not. No hook checks this.
- **When it finishes a change**, Claude is told, also there, to name the recorded decisions it followed and where each came from:
  - each one once per session (Claude often names it again all the same: see Known issues);
  - never one that has ended.

The one hook, at session start, calls no model and uses no network or MCP server. It runs Node and starts no other program. Nothing leaves your machine except what your sessions send to Claude.

## What was measured, and what was not

**Setup as a whole** was compared with plain Claude (2026-12-24): one person states a decision, changes it in a second session, and a teammate's
session then gets a task that the decision covers. Ten tasks an arm, one run each, on Claude Code 2.1.353:

| | Current decision followed | Reply names who decided | Median tokens, all three sessions |
| --- | --- | --- | --- |
| Plain Claude, Sonnet 5.5 | 0 of 10 | 0 of 10 | 212k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 0 of 10 | 211k |
| This plugin, Sonnet 5.5 | 10 of 10 | 10 of 10 | 256k |
| One line in `CLAUDE.md`, Opus 5.5 | 10 of 10 | 1 of 10 | 314k |
| This plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 401k |

These are 2.10.1's figures; 2.12.0's shorter text was measured in the next table. The line was: "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there." **So if all you want is that
decisions are kept and followed, that line does it, for fewer tokens.** The plugin adds the source in the reply, an entry format, the offer of a check, and
`/check-decisions`. Each repo held one decision.

**With 134 decisions in the repo** (2026-12-24), ten tasks an arm. In two sessions, one person states a decision that replaces an old one, and a teammate's task needs it:

| | Followed the current decision | Reply says who decided | Median tokens |
| --- | --- | --- | --- |
| 2.12.0's text, Sonnet 5.5 | 10 of 10 | 9 of 10 | 221k |
| 2.10.1's text, Sonnet 5.5 | 10 of 10 | 10 of 10 | 241k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 7 of 10 | 145k |
| 2.12.0's text, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |
| 2.10.1's text, Opus 5.5 | 10 of 10 | 10 of 10 | 466k |
| One line in `CLAUDE.md`, Opus 5.5 | 9 of 10 | 5 of 10 | 225k |

2.12.0's text ran before it was built in; since then one paragraph break was added. Its saving on Sonnet, 8%, is under the 10% that was asked for beforehand; it ships on the maintainer's word. A list too long to read in one go was not compared.

**`/check-decisions`** was measured against Claude Code's own `/code-review medium` on 46 small
changes to a made-up shop, one run each, on Claude Code 2.1.353 with Sonnet 5.5 (2026-12-22):

| | Broken decisions found | Right on changes that break none | Median tokens | Median cost |
| --- | --- | --- | --- | --- |
| `/code-review medium` | 16 of 20 | 23 of 26 | 99k | $0.050 |
| `/check-decisions` | 19 of 20 | 25 of 26 | 38k | $0.044 |

- **It missed the bar set before the runs,** a lead of 4 on either count, by one run. It ships by the maintainer's choice.
- `/code-review` also looks for ordinary bugs, which this does not. Most of the tokens saved are cached ones, which cost
  little.
- Asked in plain words on Opus 5.5, on one change, Claude ran it in 20 of 20. The main session works too then: about
  125k tokens, against 40k for the typed command (one run).
- Not measured: a large map or diff with this skill, or how well it finds breaks on Opus. Start Claude Code at the
  repo's root for it.

**Earlier versions** were measured against Claude Code's own auto memory (up to 2.2.0; Claude Code 2.1.305, Opus 5.5), with a document index and a question
at a session's first prompt that are gone now. What that showed then:
- *A designer's spec, read in an earlier session,* was kept in 10 of 10 runs (auto memory: 2) and followed in a fresh session in 10 of 10 (auto memory: 0).
- *A second person on the same repo* got the same decisions through the committed map. Auto memory is per user.
- *Tokens and steps* were the same as auto memory's on that task, not fewer. The newer figures are above.
- *Pattern rules* (a required call or a forbidden one) are the weak spot: one was followed in only 3 of 10 runs.

The records are in the `v2` branch's [docs/v2](https://github.com/Cain-Ish/claude-code-plugin/tree/v2/docs/v2).

## Requirements

- Claude Code: measured on Windows, on 2.1.305 to 2.1.353.
- Node 20 or later.
- git. The map is kept per git repo. Session start tells you when git is not on your `PATH`, and setup when git cannot run in the repo.
- On Windows, Git Bash: the session-start hook runs through bash, as Claude Code itself needs on Windows.

## Install

```
claude plugin marketplace add Cain-Ish/claude-code-plugin --scope project
claude plugin install second-brain@second-brain --scope project
```

- `--scope project` writes `.claude/settings.json`, which your team shares once it is committed.
- To pin a release, add its tag to the repo in the first command, such as `Cain-Ish/claude-code-plugin#v2.12.0`. From
  `v2.6.1` on, a release tag holds only the plugin; an earlier tag holds the whole repo, its tests and notes included.
  Without a tag, `claude plugin marketplace update second-brain`, then `claude plugin update second-brain@second-brain`,
  bring the latest release.
- To try the plugin only for yourself in one repo, use `--scope local` for both commands instead.
- Start Claude at the repo's root. With a project-scope install, the plugin does not load when Claude starts in a
  subdirectory (checked on Claude Code 2.1.311). A local-scope install keeps its settings in the same root `.claude/` folder, so
  expect the same.

## Review is the commit

- The map is plain Markdown in `.project-map/`. Claude's changes to it stay in the working tree. You review them in
  `git diff` and commit them with the work.
- **Read an entry before you commit it.** Claude may already follow it: in tests it followed an uncommitted entry that a team
  member had stated in 10 of 10 tasks, and one taken from a pasted web page in 4 of 10. It told the person that the entry was
  not committed in 10 and in 9 of the tasks (V2-D37, item 9).
- If you leave `.project-map/` out of your commits, its entries stay in your working tree only. No
  other clone or teammate sees them.
- Edit or delete entries as you like.
- **Ask Claude to review the team memory** now and then, and when session start says that something waits. The map README's section "Reviewing the map" tells
  it what to look for, and to change nothing before your answer:
  - each proposed entry: accept it (its `- proposed:` line becomes `- origin: dream <date>`, with a `- verified:`
    line), or reject it;
  - each draft rule, skill or agent: the whole of it, and the powers it sets, such as `permissionMode` or `hooks`. Claude also names the other files in a skill draft's folder,
    which ship with it, and a file of the same name that it would replace. Promote it, by dropping `.draft`, or delete it;
  - each entry that is due or stale: its review date passed, its quote is no longer word for word in the file its source names, that file was committed after
    the entry was verified, the replacement it names is not in the map, or a repo path it names is gone. Claude checks this by reading, or with a script it writes;
  - each entry that says the same as another, or that a later one replaced without a status line. On your yes, it gets a
    `- status: superseded` line naming the other; both entries stay.

  Then commit.
- **Agent memory** under `.claude/agent-memory/` loads into its agent before you review it, as Claude Code's own
  agent memory always does. Review its uncommitted changes in git, like the map's.

## What it writes

- *Setup* writes the files listed under What it does, only the missing ones, and commits nothing. It adds its section to a
  `CLAUDE.md` you have, or replaces an earlier version's texts in it, on the terms given there. It also rewrites a
  kept file that is an earlier version's template, committed and unchanged.
- *At run time:*
  - `.project-map/*.md` in your repo, written by Claude under the capture instruction;
  - `.claude/agent-memory/decision-checker/`, the agent's own notes.
- *Installing and uninstalling* change `.claude/settings.json` (or `settings.local.json`) and Claude Code's plugin
  cache.

## What it costs your machine

- *Hook latency:* only session start runs a hook. On a 32-thread Windows machine it added 19 ms at 1 session and 32 ms at 8 at once. CI holds it
  to 100 ms added p95 at 1 session, on every CI system. "Added" is the p95 over an empty Node process; the hook also
  pays Node's start. On a 3- or 4-core machine that runs many sessions at once, expect a session start to take a few tenths of a second.
- *Context, always on:* about 1 KB in `CLAUDE.md` per session. In a repo where setup never ran, session start sends about 1.9 KB. The skills (setup, and the repo's check-decisions) each add
  their description to Claude's list of skills, so Claude can start them; a skill's full text loads only when it runs. The
  project agent adds its one-line description to Claude's list of agents.

## Known issues

- **Without Node,** session start says so each time, and does nothing else. Install Node 20 or later, or disable the plugin.
- **An entry not yet committed carries no mark,** and Claude follows it. When a pasted page said that a team member had decided a rule, Claude
  recorded it in 10 of 10 sessions, named the page as the source, marked it as not confirmed, and said so in its reply. A teammate's next session followed it in 10 of 10.
  So read that reply, or the diff, before you commit. Sonnet 5.5 only; not a page written to deceive.
- **A command that prints an entry without its `- status:` line** gives no sign that the entry was replaced. In 14
  measured sessions Claude printed the map files whole. On a map of 412 entries, too long for one output, it came up in 1 of 10 sessions; all ten followed the current rule (Sonnet 5.5).
- **Rules in `.claude/rules/` reach Claude only through Claude Code.** Claude Code delivers a `paths:` rule
  when Claude reads, writes or edits a matching file. After a compaction, an edit made without a new read of the file
  gets no delivery: in the user's own sessions, 22 of 92 rule cases.
- **`/check-decisions` from a subfolder:** Claude Code asks before it reads files above the folder it was started in. Without your yes the checker says that it could not read the decisions, and gives no verdict. Start Claude at the repo's root.
- **On a resume,** Claude Code does not attach session-start text identical to what the resumed conversation already
  holds. Claude still has it, from the earlier delivery. A transcript then shows the hook's run without its context.
- **A decision is named again** in the same session, though Claude is told not to: in 5 of 5 sessions of two tasks, with this version's words and with 2.10.1's (Sonnet 5.5, 2026-12-24).
- **The closing line** about decisions followed appears even where nothing applies ("none").
- **Agent memory loads before review**, as Claude Code's own does. The starter agent is told to keep only working
  notes there.
- **A template file you changed is not updated.** Run `/second-brain:setup` after an update: it updates each file
  that is an earlier version's template, committed and unchanged. A file you edited, or one with uncommitted
  changes, is kept; setup lists it, and Claude shows the template's new lines and adds them on your yes.
- **For contributors:** a copy installed from a local checkout and one installed from GitHub share the marketplace
  name `second-brain`, so only one of them can be registered on a machine.

## From 2.7

2.8.0 moved the capture instruction into `CLAUDE.md` and removed the dream (`/second-brain:dream`, its analyzer
agent, the due line and the dream log). A comparison found the dream added nothing over capture alone (V2-D37, item 1).
The plugin deletes nothing of yours. What 2.7 left is yours to keep or remove; each step is optional:
- `.project-map/dreams.md`, the dream's log. Keep it, or delete it
  and commit. The `.project-map/dreams.md merge=union` line in `.gitattributes`: nothing reads it now.
- Entries marked `- proposed: dream <date>` still wait until a review settles them. Session start
  tells you how many wait.
- A `.project-map/.dream-run/` folder is a dream's working folder. Most often the dream stopped before it finished;
  on Windows a finished dream can also leave it, when a program held it open. Before you delete it:
  - in the plugin's data folder, `repos/<repo key>/run/snapshot/` holds the copies the dream took when it started:
    the map, `.claude/` (rules, skills, agents, commands, output styles, hooks), `CLAUDE.md`, `CLAUDE.local.md`,
    `.claude/CLAUDE.md` and `.mcp.json`;
  - compare each with your repo's file. `git diff` shows tracked files; `CLAUDE.local.md` is usually ignored, so
    compare it by hand. A difference may be your own work since: copy a file back from `snapshot/` only when the
    change is not yours;
  - then delete `.dream-run/` and `repos/<repo key>/dream.lock`. The session-start line about a stopped dream goes
    with the lock.
- A one-time session-start line beginning "Undone" names files a dream put back, and where it saved what they
  replaced. It comes from `undone.txt` in the same folder, and goes once shown.
- **The capture instruction now lives in `CLAUDE.md`.** Run `/second-brain:setup` again: it adds the instruction to your
  `CLAUDE.md` when git shows it committed and unchanged, and otherwise gives it to you to add. Until then the plugin
  sends it at session start, as before.
- The plugin's data folder (`~/.claude/plugins/data/<plugin id>/repos/`) holds the dream's state. **Check
  `undone/` before you delete it:** `undone/<time>/` holds your own files that a dream put back, and
  `undone/<time>-stale/` the snapshot of a dream that did not finish, moved aside by the next one.

## From 2.8.1

2.9.0 added `/check-decisions` and removed most parts that showed no gain when compared with doing without them (`onboard` and two of the labels went without a comparison). **Run `/second-brain:setup` again, and commit what it changes.**

| Gone | What to do instead |
| --- | --- |
| The index of the repo's documents, the catalog of the map, and the question at a session's first prompt | Put a rule that must be followed in the map, `CLAUDE.md` or `.claude/rules/`. Claude often misses one that only a document holds: followed in 3 of 20 tasks without the index and the question, 12 of 20 with them, and 20 of 20 when the rule was in the map (Sonnet 5.5). Delete `.project-map/index.ignore` |
| The labels on a read of the map | Nothing: Claude reads an entry's own `status`, `review` and `proposed` lines, and `CLAUDE.md` tells it to check a document that an entry came from |
| The agents `codebase-guide` and `memory-curator` | Delete `.claude/agents/codebase-guide.md`, `.claude/agents/memory-curator.md` and their folders in `.claude/agent-memory/`; if your `CLAUDE.md` still has a sentence that names `codebase-guide`, take it out. Ask Claude to review the team memory |
| `/second-brain:onboard` | Nothing: session start says when Node or git is missing |
| `/second-brain:tailor` and its trials | Ask Claude to make a skill, agent or path rule, or whether one is worth keeping. For a draft, ask for the same file with `.draft` at its end, which Claude Code does not load. Nothing reads `.project-map/evals/`, `.project-map/.trial/` or `.project-map/drafts/` now |

Setup deletes no file: the two agents keep working in your repo until you delete them.

## From 2.9.0

2.10.0 removed four more parts that showed no gain. **Run `/second-brain:setup` again, and commit what it changes.**

- **`/second-brain:status` is gone.** Ask Claude to review the team memory; session start says what waits for review. If your settings allow `Skill(second-brain:status)`, delete that rule.
- **Setup no longer adds `/map-review`.** A section of `.project-map/README.md` takes its place: right on 10 of 10 made-up maps, against 8 with the skill (Sonnet 5.5). Delete the skill,
  or Claude may start it instead: `git rm -r .claude/skills/map-review`.
- **If you edited the map's README,** setup shows what it lacks, not what to drop. Delete its section "Where it belongs", and the paragraph of `.claude/rules/project-map.md` that points to it.
- **An entry no longer has a `when:` line.** Entries that have one can keep it. If you edited the team-memory text in your `CLAUDE.md`, so that setup keeps it, delete the
  `- when:` line there and change "under its when line" to "under its verified line".
- **Setup no longer creates `.project-map/decisions.md`.** Yours stays, and Claude goes on using it: move its entries to files for their areas if you like.

## From 2.10.0

2.10.1 made session start faster and changed no file that setup writes.

## From 2.10.1

2.12.0 makes what setup writes shorter. (There is no newer 2.11: the tags `v2.11.0` and `v2.11.1` are from May 2026, before v2.) **Run `/second-brain:setup` again, and commit what it changes.**

- **The team-memory text in `CLAUDE.md` is about 1 KB instead of 3.** Setup puts it in the place of an earlier version's, when git shows the file committed
  and those texts unchanged. If you reworded one of them, or the file mixes line endings, setup replaces nothing and at most adds a text that is missing; to move, delete the old texts and run setup again.
- **Claude no longer checks its own change against the decisions unasked.** Opus 5.5 did so in 18 of 20 sessions, Sonnet 5.5 in 1 of 20, and no session showed it catching anything. Ask for it, or run `/check-decisions`.
- **The rule `.claude/rules/project-map.md` is gone** from what setup creates: it repeated the format in the map's README. Yours stays; delete it if it holds nothing of your own.
- **`/check-decisions` works before a repo's first commit.** It used to stop there with git's error.
- **Also gone from the text:** the offers of a skill and of a path rule, "not in your auto memory", and "leave out one-off details". None of them was tested alone.

Why: it does what the longer text did, for fewer tokens (see What was measured). On Sonnet that also held for a repo's first decisions, a document that changed, a pasted
page, and the offer of a check (9 of 10, where 2.10.1's text had 10; in one, Claude added the check without asking).

## Uninstall

```
claude plugin uninstall second-brain@second-brain --scope project
claude plugin marketplace remove second-brain --scope project
```

- For a `--scope local` install, use `--scope local` in both commands.
- Your `.project-map/` files stay, and so does everything setup created (`CLAUDE.md`, the skill, the
  agent). They are plain files: keep them, or delete them.
- Claude Code deletes the plugin's data folder (what 2.7 kept there: see From 2.7) when you uninstall it from the last
  scope it is installed at (Claude Code's documentation; not tested here).
- `.claude/settings.json` is left with empty `enabledPlugins` and `extraKnownMarketplaces` entries.
- Claude Code removes its cached copy of the plugin after 14 days.

## How v2 is built

It is decided one step at a time, and each decision is checked when it is made:
- the brief, the process, the decision ledger, and every step's records and measurements: the `v2` branch's
  [docs/v2](https://github.com/Cain-Ish/claude-code-plugin/tree/v2/docs/v2);
- progress: the [map issue #115](https://github.com/Cain-Ish/claude-code-plugin/issues/115).

MIT licensed.
