# Team Decisions

A Claude Code plugin that records your team's decisions, rules and requirements as reviewed Markdown in git, so Claude follows them in later
sessions and can check changes against them.

When someone states a rule in a session, or Claude reads a requirement in a document kept outside the repo, Claude adds a short entry to
`.project-map/`, with its source, its date and its status. You review and commit it like code. Every later session, and every teammate's, then
finds it. An entry that a later decision replaces is marked, not deleted.

It was called `second-brain` until 2.12.0. **Updating from there takes two commands:** see [CHANGELOG.md](CHANGELOG.md).

## Do you need it?

Perhaps not. One line in `CLAUDE.md` gets decisions kept and followed too, for fewer tokens: "This project's decisions are kept in
`docs/decisions.md`. When someone states a new one, add it there." The plugin adds:
- the source in Claude's reply, so you see who decided;
- one format for entries, with a status when a decision changes;
- `/check-decisions`, which checks your uncommitted change;
- the offer of an automatic check when a tool could enforce a rule.

These are instructions Claude follows, not locks: no hook blocks a write.

| Ten tasks each, 134 decisions in the repo | Followed the current decision | Reply says who decided | Median tokens |
| --- | --- | --- | --- |
| This plugin, Sonnet 5.5 | 10 of 10 | 9 of 10 | 221k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 7 of 10 | 145k |
| This plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |
| One line in `CLAUDE.md`, Opus 5.5 | 9 of 10 | 5 of 10 | 225k |

On 46 small changes, `/check-decisions` found 19 of 20 broken decisions, and Claude Code's own `/code-review medium` 16 of 20 (Sonnet 5.5). That is short of
the lead we had asked for before the runs, by one. All figures, and what was not measured:
[results](https://github.com/Cain-Ish/claude-code-plugin/blob/v2/docs/v2/results.md).

## Requirements

- Claude Code, Node 20 or later, and git. On Windows also Git Bash.
- Live sessions were tested on Windows only, on Claude Code 2.1.305 to 2.1.353. On macOS and Linux only the self-test and a speed test run, in CI.

## Install

```
claude plugin marketplace add Cain-Ish/claude-code-plugin --scope project
claude plugin install team-decisions@second-brain --scope project
```

Then start Claude at the repo's root, run `/team-decisions:setup`, review what it wrote, and commit it.

- The marketplace kept the name `second-brain`, so that existing installs keep working.
- `--scope project` writes `.claude/settings.json`, which your team shares once it is committed. To try the plugin alone, use `--scope local` in both commands.
- **Start Claude at the repo's root.** With a project-scope install the plugin does not load from a subdirectory (checked on Claude Code 2.1.311); expect the same at local scope.
- To pin a release, add its tag to the first command, such as `Cain-Ish/claude-code-plugin#v2.12.0` (that one still has the old name).

**To update:** `claude plugin marketplace update second-brain`, then `claude plugin update team-decisions@second-brain --scope project`. Then run setup again, which
updates its own files, and read [CHANGELOG.md](CHANGELOG.md).

## Use it

- **State a decision** as you work: "from now on, amounts are whole cents". Claude records it. **Read the entry before you commit it:** Claude may already
  follow an uncommitted one, also one taken from a pasted web page.
- **Work as usual.** Claude reads the area's decisions before it changes something, and names the ones it followed and who made them.
- **Check a change** with `/check-decisions`, or ask in your own words whether it fits the team's decisions. For a plan, ask the `decision-checker` agent.
- **Review the team memory** now and then: ask Claude to. It looks for entries that are due, stale, doubled or replaced, and for drafts and proposed entries,
  and changes nothing before your answer.

An entry looks like this. You can edit or delete it as you like:

```
### Money
> Every amount is a whole number of cents, never a fraction.

- id: money-in-cents
- source: the team lead, 2026-12-24
- verified: 2026-12-24 stated in a session
```

An entry can also have `- review: <date>`, when it should be checked again. When a new decision replaces, narrows or ends it, it gets a line such as
`- status: superseded 2027-01-10 by <the new entry's id>: <what still holds>`.

## What setup writes

`/team-decisions:setup` creates what is missing, commits nothing and deletes nothing:

- **`CLAUDE.md`:** four instructions, about 1 KB: keep decisions in the map, check that the document an entry came from still says it, name the decisions followed, and
  offer a check for a rule that a tool can enforce. They work for a teammate without the plugin too. If you have a `CLAUDE.md` or `.claude/CLAUDE.md`, setup adds a
  section when git shows the file committed and unchanged, and otherwise gives you the text. If there is only an `AGENTS.md`, the new `CLAUDE.md` imports it, because
  Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`. Beside a `CLAUDE.md` you already have, it only offers you that import.
- **`.claude/skills/check-decisions/`:** the `/check-decisions` skill.
- **`.claude/agents/decision-checker.md`:** the agent that skill runs. It keeps its own notes in `.claude/agent-memory/decision-checker/`, which load before you review
  them, as Claude Code's agent memory always does.
- **`.project-map/README.md`:** the entry format, and how Claude reviews the map.

Run it again after an update. It replaces an earlier version's file or text only when that is committed and unchanged. A file you edited is kept, and Claude offers you
the new lines (not for `CLAUDE.md` or a topic file). If you reword one of the instructions in `CLAUDE.md`, setup keeps yours as long as its opening words are there.

Claude can start setup itself, and asks your permission the first time. To allow it in advance, add `Skill(team-decisions:setup)` to your settings.

## What it costs, and what leaves your machine

- **One hook, at session start.** It calls no model, uses no network and starts no other program. It sends Claude those of the four instructions that your `CLAUDE.md` lacks:
  nothing after setup, about 1.9 KB before it. It also tells you when entries or drafts wait for review, or when Node or git is missing.
- **Time:** the hook added 19 ms to a session start, and 32 ms with 8 sessions starting at once (on a 32-thread Windows machine).
- **Context:** about 1 KB in `CLAUDE.md`, plus one description each for two skills and an agent.
- **Privacy:** the plugin sends nothing anywhere. Your sessions send to Claude what they always do, which includes the entries Claude reads.

## Known issues

- **An entry not yet committed carries no mark,** and Claude follows it. When a pasted page said that a team member had decided a rule, Claude recorded it in 10 of 10 sessions. It
  named the page as the source and said so in its reply, but a teammate's next session followed it in 10 of 10 (Sonnet 5.5).
- **Without `.project-map/` in your commits,** its entries stay in your working tree, and no teammate sees them.
- **A decision is named again** in the same session, though Claude is told not to, and the closing line about decisions appears even where none applies.
- **A command that prints an entry without its `- status:` line** gives no sign that it was replaced. On a map of 412 entries this came up in 1 of 10 sessions; all ten
  followed the current rule.
- **Rules in `.claude/rules/`** reach Claude only when Claude Code delivers them: after a compaction, not for an edit made without a new read of the file.
- **`/check-decisions` from a subfolder** asks before it reads files above it. Without your yes it gives no verdict.
- **On a Mac without the Command Line Tools,** session start does not notice that git is missing: a placeholder named `git` is there.
- **Without Node,** session start says so each time, and does nothing else.
- **On a resume,** a transcript can show the session-start hook without its text. Claude still has it, from the earlier delivery.
- **For contributors:** a copy from a local checkout and one from GitHub share the marketplace name, so only one can be registered on a machine.

## Uninstall

```
claude plugin uninstall team-decisions@second-brain --scope project
claude plugin marketplace remove second-brain --scope project
```

Use the scope you installed at. Your `.project-map/` files and what setup created stay: they are plain files to keep or delete. `.claude/settings.json` keeps empty
`enabledPlugins` and `extraKnownMarketplaces` entries, and Claude Code removes its cached copy after 14 days. If you ever ran 2.7, read From 2.7 in
[CHANGELOG.md](CHANGELOG.md) first: Claude Code's documentation says it deletes the plugin's data folder.

## Development

Work goes on in branch `v2`; `main` holds only what you install. The decisions, tests and measurements are in
[docs/v2](https://github.com/Cain-Ish/claude-code-plugin/tree/v2/docs/v2), and open work is in [issue #115](https://github.com/Cain-Ish/claude-code-plugin/issues/115).
Licence: MIT.
