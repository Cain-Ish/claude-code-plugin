# Team Decisions

A Claude Code plugin that records your team's decisions, rules and requirements as reviewed Markdown in git, so Claude follows them in later
sessions and can check changes against them.

When someone states a rule in a session, or Claude reads a requirement in a document kept outside the repo, Claude adds a short entry to
`.project-map/`, with its source, its date and its status. You review and commit it like code. Every later session, and every teammate's, then
finds it. An entry that a later decision replaces is marked, not deleted. Claude Code's own auto memory stays on one machine; these entries are the
team's, in git.

The plugin was called `second-brain` up to 2.12.0. **Coming from there, read [CHANGELOG.md](CHANGELOG.md) before you update.**

## Do you need it?

Perhaps not. One line in `CLAUDE.md` gets decisions kept and followed too. Against an earlier build of the plugin it took fewer tokens on Opus 5.5 and more on Sonnet 5.5: "This project's decisions are kept in
`docs/decisions.md`. When someone states a new one, add it there." The plugin adds:
- the source in Claude's reply, so you see who decided;
- one format for entries, with a status when a decision changes;
- `/check-decisions`, which checks your uncommitted change;
- the offer of an automatic check when a tool could enforce a rule. Claude is told not to add one unasked.

These are instructions Claude follows, not locks: no hook blocks a write.

**What it costs beside plain Claude** (total tokens of small tasks, all of them done with and without the plugin, on Sonnet 5.5 and Opus 5.5):
- in a repo without decisions, 5% more on Sonnet 5.5 and 2% fewer on Opus 5.5, which is within the noise;
- where one of 134 short decisions applies, 18% more on both in 2.14.0, which sent them whole; with names only, this was not compared with plain Claude. That Claude followed the decision in 10 of 10, plain Claude in none;
- where the decisions are too many to be sent whole (over some 15 as people write them, see [below](#what-it-costs-and-what-leaves-your-machine)), up to 10% more on a one-line
  task in a repo with 122 of them (medians; 10% on Sonnet 5.5, 7% on Opus 5.5). Every request there carries some 2,000 tokens more.

The table compares an earlier version (2.12.0), which cost more than this one, with the one line, over two sessions that also record a decision:

| Ten tasks each, one run a task, 134 decisions in the repo | Followed the current decision | Reply says who decided | Median tokens, two sessions |
| --- | --- | --- | --- |
| This plugin, Sonnet 5.5 | 10 of 10 | 9 of 10 | 221k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 7 of 10 | 145k |
| This plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |
| One line in `CLAUDE.md`, Opus 5.5 | 9 of 10 | 5 of 10 | 225k |

On 46 small changes, `/check-decisions` found 19 of 20 broken decisions, and Claude Code's own `/code-review medium` 16 of 20 (Sonnet 5.5). Before the
runs we had asked for a lead of 4, so it missed that by one. Asked the same thing without the skill, Claude finds as many. With about 450 decisions the skill does it for 27%
(Sonnet 5.5) to 54% (Opus 5.5) fewer tokens; with 16 it costs more. The comparisons in full, and what was not measured:
[results](https://github.com/Cain-Ish/claude-code-plugin/blob/dev/docs/v2/results.md).

## Requirements

- Claude Code 2.1.139 or later, Node 20 or later, and git. On Windows also Git Bash. Without Node, Claude Code reports a hook error, `Executable not found in $PATH: "node"`, and Claude gets no decisions at session start.
- Live sessions were tested on Windows only, on Claude Code 2.1.305 to 2.1.353. On macOS, only the self-test and a speed test run, in CI. They run on
  Linux too, but Linux is not a target for now.

## Install

```
claude plugin marketplace add Cain-Ish/claude-code-plugin --scope project
claude plugin install team-decisions@second-brain --scope project
```

Then start Claude at the repo's root, run `/team-decisions:setup`, review what it wrote, and commit it.

- The marketplace kept the name `second-brain`, so that existing installs can move.
- `--scope project` writes `.claude/settings.json`, which your team shares once it is committed. To try the plugin alone, use `--scope local` in both
  commands, which writes `.claude/settings.local.json`.
- **Start Claude at the repo's root.** With a project-scope install the plugin does not load from a subdirectory (checked on Claude Code 2.1.311); expect the
  same at local scope.
- To pin a release, add its tag to the first command: `Cain-Ish/claude-code-plugin#<tag>`. In `v2.12.0` and earlier the plugin is still
  `second-brain@second-brain`, and tags before `v2.6.1` hold the whole repo.

**To update,** read [CHANGELOG.md](CHANGELOG.md) first: coming from `second-brain`, the second command differs. Otherwise run these, with the scope you
installed at, and then setup again, which updates its own files:

```
claude plugin marketplace update second-brain
claude plugin update team-decisions@second-brain --scope project
```

## Use it

- **State a decision** as you work: "from now on, amounts are whole cents". Claude records it in the file for its area, such as `.project-map/money.md`.
  **Read the entry before you commit it:** Claude may already follow an uncommitted one, also one taken from a pasted web page.
- **Work as usual.** Claude has the decisions in view from the start, or, where they are too many, their names, and looks up the one that fits the task. It names the ones it followed and who made them. When an entry came
  from a document, it is told to check that the document still says so, and to follow the document if not.
- **Put a rule that must be followed** in the map, `CLAUDE.md` or `.claude/rules/`. Claude often misses one that only another document in the repo holds.
- **Check a change** with `/check-decisions`, or ask in your own words whether it fits the team's decisions. For a plan, ask the `decision-checker` agent.
- **Review the team memory** now and then: ask Claude to. It looks for entries whose review date has passed, whose source has changed, or that say the same as
  another, and changes nothing before your answer. It also lists what waits for your yes: rule, skill or agent files ending in `.draft`, which Claude Code
  does not load, and entries that a version up to 2.7 marked `- proposed:`. Before you accept a draft, read all of it, and the powers it sets, such as
  `permissionMode` or `hooks`.

An entry looks like this. You can edit or delete it as you like:

```
### Money
> Every amount is a whole number of cents, never a fraction.

- id: money-in-cents
- source: the team lead, 2026-12-24
- verified: 2026-12-24 stated in a session
```

It can also have `- review: <date>`, when it should be checked again. When a new decision replaces, narrows or ends it, it gets a line such as
`- status: superseded 2027-01-10 by <the new entry's id>: <what still holds>`; the other words are `narrowed`, `expired` and `done`.

## What setup writes

`/team-decisions:setup` creates what is missing and commits nothing. It deletes no file, but for one case: when you agree to split a long
decisions file, Claude deletes the old one after checking that every entry has moved.

- **`CLAUDE.md`:** four instructions, about 1 KB: keep decisions in the map, check that the document an entry came from still says it, name the decisions
  followed, and offer a check for a rule that a tool can enforce. They work for a teammate without the plugin too.
  - If you have a `CLAUDE.md` or `.claude/CLAUDE.md`, setup adds a section when git shows the file committed and unchanged, and otherwise gives you the text.
  - Claude fills the empty "Check your work" lines with the repo's test, lint and build commands, and deletes those it has none for. If your own `CLAUDE.md`
    names no test command, it offers you the line.
  - If there is only an `AGENTS.md`, the new `CLAUDE.md` imports it, because Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`. Beside a
    `CLAUDE.md` you already have, it only offers you that import.
- **`.claude/skills/check-decisions/`:** the `/check-decisions` skill.
- **`.claude/agents/decision-checker.md`:** the agent that skill runs. While Claude Code's auto memory is on, it keeps notes in
  `.claude/agent-memory/decision-checker/`. They load before you review them, as agent memory always does, so review them in git too.
- **`.project-map/README.md`:** the entry format, and how Claude reviews the map.

Run it again after an update. It replaces an earlier version's file, or its text in `CLAUDE.md`, only when that is committed and unchanged:
- of the other files, one that you edited is kept, and Claude offers you the new lines;
- an instruction in `CLAUDE.md` that you reworded is kept, as long as its opening words are there.

Claude can start setup itself, and asks your permission the first time. To allow it in advance, add `Skill(team-decisions:setup)` to your settings.

## What it costs, and what leaves your machine

- **One hook, at session start** (also after `/clear`, a resume, a fork or a compaction). It calls no model, uses no network and starts no other program. It
  sends Claude those of the four instructions that your `CLAUDE.md` lacks: nothing once they are all there, about 2 KB in a repo without setup. It also sends
  every decision in force as one line, up to 4,500 characters in all, which is some 15 decisions as people write them. Where they do not fit, it sends the decisions' names
  by file, up to 9,500 characters, and Claude looks up a decision whose name fits the task. Where the names do not fit either, it lists the files, in at most 2 KB. One sentence asks Claude to record a decision that you state in passing. It
  tells you when Node is too old or git is missing, and, in a new session or after `/clear`, when entries or drafts wait for review. Outside a git repository it does
  nothing.
- **Time:** beside starting Node, the hook adds up to 50 ms to a session start in a repo with twelve decision files, and up to 70 ms with 8 starting at once (95th percentile, on a quiet 32-thread Windows machine).
  On a 3- or 4-core machine that starts many sessions at once, expect a few tenths of a second.
- **Context:** about 1 KB in `CLAUDE.md`, the decisions as above (about 1,300 tokens at 4,000 characters, at most about 3,000, sent again after a resume or a compaction), plus one description each for two skills (setup and `/check-decisions`) and an agent.
- **Privacy:** the plugin sends nothing anywhere. Your sessions send to Claude what they always do, which includes the entries Claude reads.

## Known issues

- **An entry not yet committed carries no mark,** and Claude follows it. When a pasted page said that a team member had decided a rule, Claude recorded it in
  10 of 10 sessions. It named the page as the source, marked the entry as not confirmed and said so in its reply. Once the entry was in the repo, a
  teammate's session followed it in 10 of 10 (Sonnet 5.5; the page was not written to deceive).
- **Without `.project-map/` in your commits,** its entries stay in your working tree, and no teammate sees them.
- **With more than some 15 decisions, a name has to say what its decision is about.** Claude then sees the names only. Where the name shared no word with the request ("Crashes" for a lookup that
  finds nothing), Claude followed the decision in 12 of 20 (Sonnet 5.5) and 14 of 20 (Opus 5.5); with a plain name in 20 of 20 on both.
- **A rule for every change belongs in `CLAUDE.md`,** such as "no new dependency without asking". Claude looks a decision up when its name fits the task, and the name of such a rule fits none in particular.
- **Claude can name the same decision again** later in a session, though it is told to name each once (3 of 20 sessions on Sonnet 5.5 and 2 of 10 on Opus 5.5, mostly where it applied again), and may end a reply with "none" where no decision applied.
- **Claude can miss that an entry was replaced** when it searches a long map file and prints an entry without its `- status:` line. On a map of 412 entries
  this came up in 1 of 10 sessions; all ten followed the current rule.
- **A rule in `.claude/rules/` with `paths:`** reaches Claude when it reads or edits a matching file. After a compaction, an edit made without reading the file
  again gets no rule. That is Claude Code's own behaviour.
- **`/check-decisions` from a subfolder** asks before it reads files above it. Without your yes it gives no verdict.
- **Git problems:** on a Mac without the Command Line Tools, session start does not notice that git is missing, since a placeholder named `git` is there. When
  git cannot read the repo, or does not trust its folder, only setup says so.
- **Without git, or with Node below 20,** session start says so each time, and does nothing else. Without Node it cannot run, and Claude Code reports a hook error.
- **For contributors:** a copy from a local checkout and one from GitHub share the marketplace name, so only one can be registered on a machine.

## Uninstall

```
claude plugin uninstall team-decisions@second-brain --scope project
claude plugin marketplace remove second-brain --scope project
```

Use the scope you installed at. Your `.project-map/` files and what setup created stay: they are plain files to keep or delete. The settings file keeps empty
`enabledPlugins` and `extraKnownMarketplaces` entries, and Claude Code removes its cached copy after 14 days. If you ever ran 2.7, see From 2.7 in
[CHANGELOG.md](CHANGELOG.md): its data folder has the old name, and may hold files of yours.

## Development

Work goes on in branch `dev`; `main` holds only what you install. The rules in force are in
[.project-map](https://github.com/Cain-Ish/claude-code-plugin/tree/dev/.project-map); how each was decided, the tests and the measurements are in
[docs/v2](https://github.com/Cain-Ish/claude-code-plugin/tree/dev/docs/v2), and open work is in [issue #115](https://github.com/Cain-Ish/claude-code-plugin/issues/115).
Licence: MIT.
