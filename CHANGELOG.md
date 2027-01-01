# Changelog: what to do when you update

Newest first. Each part says what to do when you come from that version; do every part above yours too. The parts for older versions name the commands of
their time: where one says `/second-brain:setup`, run `/team-decisions:setup`, once, at the end.

## From 2.16.0

**Nothing to do.** With more than some 15 decisions, where Claude looks a decision up by its name, it is now asked to tell you once in a session who made it. 2.16.0 left that out in most sessions on Sonnet 5.5, and in nearly half on Opus 5.5. Only a project whose names were within 52 characters of the limit (9,500, about 180 decisions) notices anything else: Claude gets the list of its files in place of the names.

## From 2.15.0

**Check your Claude Code:** the plugin now needs 2.1.139 or later (`claude --version`), since session start runs Node directly, without a shell before it. On an older one expect a hook error at each session start, and no decisions sent; update Claude Code. On Windows that takes about a third off its time, 66 ms in place of 100. Where Node is missing, Claude Code now reports
`Executable not found in $PATH: "node"`, in place of the plugin's message.

**Nothing else to do.** Claude on Sonnet 5.5 now also records a decision that you mention in passing, beside a task that it does not touch. Before, it mostly left such a decision out, or offered to record it. If you told Claude decisions that way, look in
`.project-map/` whether they are there.

**A rule for every change belongs in `CLAUDE.md`,** not in `.project-map/`, where Claude looks up what fits its task.

## From 2.14.1

**Nothing to do, but look at your headings.** With more than some 15 decisions (4,500 characters as lines), Claude now gets their names at session start, the `###` headings in `.project-map/`, and looks up the one that
fits its task. Before, it got lines up to some 30 decisions, and above that the names of the files, of which it often opened one for nothing: a one-line task in a repo with 122 decisions took twice the tokens of plain Claude on Sonnet 5.5, and now takes at most about 10% more.

**So a heading should say what its decision is about,** in the words that someone would use for the task: "Lookups that find nothing", not "Crashes". Ask Claude to go through the headings in `.project-map/` if yours are short.

## From 2.14.0

**Nothing to do.** A session that moves into a git worktree now gets the worktree's decisions at session start. Before, it got those of the folder where the session started.

## From 2.13.6

**Nothing to do for the main change:** at session start Claude gets every decision in force as one line, so it opens no file to find them. That takes fewer steps, so fewer tokens. In 2.14.0 and 2.14.1, where they do not fit (some 30 decisions as people write
them, 9,500 characters), Claude gets the names of the files in `.project-map/` that hold decisions, and reads only those that fit the task.

**If your repo has few decisions and Claude still opens the files,** look in `.project-map/` for text that is not an entry, such as a rule in plain sentences. One such text keeps the whole repo from getting lines, so that the rule is not
overlooked. Ask Claude to turn it into an entry.

**If all your decisions sit in one long file,** such as `captured.md` from an early version, commit it and run `/team-decisions:setup`. It offers to split the file by area. On your yes, Claude moves each decision word for word, without its old
`- when:` line, which nothing reads, and then deletes the old file. Setup's other updates run as always. Review the diff, then commit it.

## From 2.13.5

**Run `/team-decisions:setup` again, and commit what it changes:** `.project-map/README.md` and `.claude/agents/decision-checker.md`. They spoke of entries "proposed by a dream" without saying
what that is. They now say that versions up to 2.7 wrote those entries, and what a `.draft` file is. What Claude is asked to do has not changed, so nothing breaks if you wait. Setup changes a file only where
git shows it committed and unchanged.

## From 2.13.4

**Run `/team-decisions:setup` again, and commit what it changes:** `.claude/skills/check-decisions/SKILL.md`. In the terminal, `/check-decisions` ran in the background, so Claude's turn ended before it could tell
you the result. Now Claude waits for the check, and so do you, and answers in the same turn. Setup changes the file only where git shows it committed and unchanged; in your own version, add the line `background: false` under
`context: fork`.

## From 2.13.3

**If the "Check your work" lines in your `CLAUDE.md` are still empty, run `/team-decisions:setup` again,** and commit what it changes. It now fills lines that an earlier setup left empty, or
deletes them, and offers a test command for a `CLAUDE.md` of your own that names none. Ask for setup also when the layout looks complete: Claude now starts it then too. Otherwise nothing to do.

## From 2.13.2

**Run `/team-decisions:setup` again, and commit what it changes:** `.project-map/README.md`. It now tells Claude not to record the task it was given, or what a file of the repo already
says, as a decision: 2.13.2 did that in 7 of 20 ordinary sessions, 2.13.3 in none of 20. It also asks Claude to keep out a person's name that nobody gave. Setup changes the file only where git
shows it committed and unchanged. Look through your topic files for entries that only repeat a task, and delete them.

## From 2.13.1

Nothing to do. 2.13.2 corrects two lines of setup's report and changed no file that setup writes.

## From 2.13.0

**Run `/team-decisions:setup` again, and commit what it changes:** one sentence of the team-memory text in `CLAUDE.md`. It asks Claude to name a decision once in a session. The old
wording did that on Opus 5.5 only; the new one also does it in 4 of 5 sessions on Sonnet 5.5. Setup changes it only where git shows the file committed and that sentence unchanged. The old
sentence does no harm if you keep it.

## From 2.12.0

**The plugin is now called `team-decisions`.** It keeps your team's decisions, rules and requirements, and the old name promised more. What it does has not
changed. The marketplace is still called `second-brain`.

**Run both commands in each repo that uses the plugin.** In the second, name the scope you installed it at, `project` or `local`:

```
claude plugin marketplace update second-brain
claude plugin install team-decisions@second-brain --scope project
```

- **Do not skip the second one.** After the first, or after an auto-update if you turned that on, the next session moves your settings to the new name but does
  not install the plugin under it. Until you run the second, sessions start without the plugin. Your `CLAUDE.md` and `.project-map/` go on working.
- **Use `install`, not `update`,** in it this time: at project scope, `claude plugin update` answers that the plugin is not installed.
- **Installed at `user` scope,** you need only the first command.
- **At project scope, commit the changed `.claude/settings.json`.** Each teammate runs both commands too.
- **Run `/team-decisions:setup`, and commit what it changes:** the new name in `.project-map/README.md`. If you edited that file, change the name there yourself.
- **If your settings allow `Skill(second-brain:setup)`,** change it to `Skill(team-decisions:setup)`.
- **If you pinned a tag,** nothing changes until you move the pin. In place of the first command, run
  `claude plugin marketplace add Cain-Ish/claude-code-plugin#<new tag> --scope project`, with your scope.
- **Coming from 2.7?** Its data folder keeps the old name, in `~/.claude/plugins/data/`, and the renamed plugin does not look there. So the session-start lines
  about a stopped dream or "Undone" files, which From 2.7 describes, no longer come: look in that folder yourself.

## From 2.10.1

2.12.0 makes what setup writes shorter. (There is no newer 2.11: the tags `v2.11.0` and `v2.11.1` are from May 2026, before v2.) **Run `/second-brain:setup` again, and commit what it changes.**

- **The team-memory text in `CLAUDE.md` is about 1 KB instead of 3.** Setup puts it in the place of an earlier version's, when git shows the file committed
  and those texts unchanged. If you reworded one of them, or the file mixes line endings, setup replaces nothing and at most adds a text that is missing; to move, delete the old texts and run setup again.
- **Claude no longer checks its own change against the decisions unasked.** Opus 5.5 did so in 18 of 20 sessions, Sonnet 5.5 in 1 of 20, and no session showed it catching anything. Ask for it, or run `/check-decisions`.
- **The rule `.claude/rules/project-map.md` is gone** from what setup creates: it repeated the format in the map's README. Yours stays; delete it if it holds nothing of your own.
- **`/check-decisions` works before a repo's first commit.** It used to stop there with git's error.
- **Also gone from the text:** the offers of a skill and of a path rule, "not in your auto memory", and "leave out one-off details". None of them was tested alone.

Why: it does what the longer text did, for fewer tokens (the main comparison: [results](https://github.com/Cain-Ish/claude-code-plugin/blob/dev/docs/v2/results.md)). On Sonnet that also held for a repo's first decisions, a document that changed, a pasted
page, and the offer of a check (9 of 10, where 2.10.1's text had 10; in one, Claude added the check without asking).

## From 2.10.0

2.10.1 made session start faster and changed no file that setup writes.

## From 2.9.0

2.10.0 removed four more parts that showed no gain. **Run `/second-brain:setup` again, and commit what it changes.**

- **`/second-brain:status` is gone.** Ask Claude to review the team memory; session start says what waits for review. If your settings allow `Skill(second-brain:status)`, delete that rule.
- **Setup no longer adds `/map-review`.** A section of `.project-map/README.md` takes its place: right on 10 of 10 made-up maps, against 8 with the skill (Sonnet 5.5). Delete the skill,
  or Claude may start it instead: `git rm -r .claude/skills/map-review`.
- **If you edited the map's README,** setup shows what it lacks, not what to drop. Delete its section "Where it belongs", and the paragraph of `.claude/rules/project-map.md` that points to it.
- **An entry no longer has a `when:` line.** Entries that have one can keep it. If you edited the team-memory text in your `CLAUDE.md`, so that setup keeps it, delete the
  `- when:` line there and change "under its when line" to "under its verified line".
- **Setup no longer creates `.project-map/decisions.md`.** Yours stays, and Claude goes on using it: move its entries to files for their areas if you like.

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
