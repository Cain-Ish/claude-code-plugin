This release adds a skill that checks your change against the team's decisions, and removes the parts that showed no gain when compared with doing without them.

## New

- `/check-decisions` hands your uncommitted diff to the `decision-checker` agent. On 46 small changes with Sonnet 5.5 it found 19 of 20 broken decisions, against 16 for Claude Code's `/code-review medium`, at 38k tokens against 99k. That missed the bar set beforehand by one run; it ships by the maintainer's choice.
- `/map-review` also finds entries that say the same thing and entries a later one replaced. It asks before it marks anything.
- Setup's `CLAUDE.md` section gains two instructions: check an entry's source before following it, and name the decisions you followed.

## Fixed

- Setup offers the `@AGENTS.md` import when your repo has an `AGENTS.md` beside a `CLAUDE.md`. Claude Code reads only the second by default.
- If you reworded one of the plugin's instructions in `CLAUDE.md`, setup keeps your wording and no longer adds a second copy.
- `/second-brain:status` says so when a folder is not in a git repository, instead of telling you to run setup.

## Removed

- `/second-brain:tailor` and its trials, and `/second-brain:onboard`.
- The agents `codebase-guide` and `memory-curator`. The copies in your repo keep working.
- The document index at session start, and the question asked before your first prompt. A rule that must be followed belongs in the map, `CLAUDE.md` or `.claude/rules/`: Claude will often miss one that only another document holds.
- All labels on a read of the map, "unreviewed" included. Nothing marks an entry that is not committed yet, so read it before you commit it.

One hook is left, at session start.

## Upgrading

1. `claude plugin marketplace update second-brain`
2. `claude plugin update second-brain@second-brain`
3. Run `/second-brain:setup` again, review the diff and commit it.

The README's "From 2.8.1" says what you can delete, and has one sentence to put in your `CLAUDE.md` by hand.

## Known limits

- The comparisons ran on Sonnet 5.5, in small made-up repos.
- Hook timing: on a quiet 32-thread Windows machine, session start added 59 ms with one session and 95 ms with 8 at once (2.8.1: 75 and 116). On a busier one, up to 86 and 156 ms.
- Fix commits in the last 30 days, by part: setup 7, session start and the removed hooks 6, the shared map code 5, templates 3, status 2.
