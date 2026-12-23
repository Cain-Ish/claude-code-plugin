# second-brain v2

A Claude Code plugin that keeps the decisions your team makes with Claude where every later session, and every
teammate's, finds them. When someone states a rule in a session, or Claude reads a requirement in a document kept
outside the repo, Claude records it as a short entry in `.project-map/`: plain Markdown with its source, its date and
its status, which you review and commit like code. An entry that a later decision replaces is marked, not deleted.
`/check-decisions` checks your uncommitted change against the entries, and the `decision-checker` agent checks a plan.
Claude Code's own auto memory stays on one machine and is advisory; these entries are the team's, in git.

These are instructions Claude follows, not locks: no hook blocks a write. Keeping decisions claims no saving in tokens
or steps; on the measured task, it cost the same as Claude Code's own memory.

`/second-brain:setup` adds what this needs to a repo: a short `CLAUDE.md`, a rule scoped by `paths:`, a review skill,
`/check-decisions` with the project agent it runs, and `.project-map/`.

**Status:** `2.8.1` is the latest release; From 2.7 says what it removed. Work goes on in branch `v2`.
- It has been tested in live Claude Code sessions on Windows only.
- On macOS and Linux, only its self-test has run, in CI. Windows and macOS are the targets; Linux is skipped for now.

## What it does

- **`/second-brain:setup`** creates what is missing and never commits. It also updates a file that is an earlier
  version's template, committed and unchanged, so nothing of yours is in it; a file you changed is kept, and Claude
  offers to add the template's new lines. It sets up:
  - `CLAUDE.md`, under 200 lines, pointing to the team memory. If you already have one (`CLAUDE.md` or
    `.claude/CLAUDE.md`), it adds a short section at its end when git shows that file committed and unchanged, and
    otherwise gives you the section to add. If the repo has only an `AGENTS.md`, the `CLAUDE.md` it creates starts
    with `@AGENTS.md`: Claude Code reads `AGENTS.md` only when there is no `CLAUDE.md`, so the import keeps it read.
    The section ends with three instructions: keep decisions in the map, check an entry's source before following it,
    and name the decisions followed. So a teammate without the plugin gets them too (V2-D37, items 2 and 5). Setup adds
    each one that a file with the section lacks, on the same terms.
  - `.claude/rules/project-map.md`: the entry format. Its `paths:` load it only when Claude touches a map file.
  - `.claude/skills/map-review/`, which you run to promote drafts, settle entries due for review, mark duplicates and
    replaced entries, and accept or reject entries marked `- proposed: dream`. Claude may also start it when you ask to
    tidy the team memory, or when something waits and you agree to review it.
  - `.claude/skills/check-decisions/`: `/check-decisions` hands your uncommitted diff to the `decision-checker` agent.
    Claude also runs it when you ask, in your own words, whether a change fits the team's decisions.
  - `.claude/agents/decision-checker.md`, a project agent with `memory: project`, which checks a change or plan against
    the recorded decisions.
  - `.project-map/README.md` and a first topic file `decisions.md`. The README's table "Where it belongs" tells Claude the home of each
    kind of knowledge. A rule a tool can enforce, a repeated procedure, or a rule for certain paths still becomes an
    entry, and Claude also offers you a check, a skill or a path rule. It never makes one live by itself.

  It warns when Claude Code's auto memory is off, since the agent's memory then does nothing. Its report names the
  branch it wrote on and any uncommitted work that was already there, lists the files you kept that differ from this
  version's templates because you changed them (Claude offers their new lines), and says where the agent keeps its
  notes.
- **At session start**, and again after `/clear`, a resume, a fork or a compaction, Claude gets
  each of the three instructions setup writes that neither `CLAUDE.md` nor `.claude/CLAUDE.md` holds: nothing, once
  setup has run. It is not shown a list of the repo's documents: see From 2.8.1.

  At session start and after `/clear`, not after a resume or a compaction, you see these lines when they apply:
  - *waiting for review:* drafts, and entries marked `- proposed: dream`;
  - two lines that only 2.7.0's leftovers can cause: see From 2.7.

  Claude's first start of each of the plugin's skills asks your permission; to allow them in advance, add rules such
  as `Skill(second-brain:status)` to your settings.
- **When someone states a decision or rule in passing**, or Claude reads a document of requirements from outside the repo, Claude is told
  to add it to the topic file in `.project-map/` that covers its area, or to start one with `name` and `description`
  front matter (an older `captured.md` stays valid). Each entry is versioned:
  - `id`: a short slug other entries can point to;
  - `source`: who stated it or which document, ending with the date;
  - `when`: the kinds of work it applies to;
  - `verified`: when and how it was last confirmed;
  - optionally `review`: a date by which it should be checked again.

  Claude is also told:
  - to keep project decisions there rather than in its auto memory;
  - to end the source line with the date, putting other detail in parentheses before it;
  - when a new decision replaces, narrows or ends an entry, to keep the old one and add
    `- status: <superseded|narrowed|expired|done> <date> by <the new entry's id>: <what still holds>` under its
    when line.

  The versions themselves are git's: an entry is reviewed once its file is committed with it.
- **When Claude reads a map file in the main session** with the Read tool, a hook labels its entries. Every Bash
  command that names the `.project-map` folder carries the labels of every entry not yet committed, whatever it
  printed, and those of the committed entries it printed. A Bash command that exits with an error gets them too:
  - "unreviewed, not yet committed", until you commit them;
  - an entry with a `- status:` line gets `status: <the line's start>`. So a command that shows the entry without
    that line still says it was superseded or narrowed;
  - if the map file itself cannot be read, one label says to treat every entry in it as unreviewed and unverified;
  - "proposed by a dream <date>, not yet accepted", until review accepts it;
  - "review due since <date>", once the entry's `review` date has passed;
  - "replaced by <id>, which the map does not hold", when a status line points to an id that no map file holds.

  When the hook cannot see all of a command's output (a command run in the background, or output past Claude Code's
  limit, which it saves to a file), it gives every map file's labels. A Grep whose path or glob names the folder, and a
  PowerShell command that names it, get the same labels. Reads by subagents, and the output of a command that
  does not name the folder, are not labelled: see Known issues.
- **Before it follows an entry**, Claude is told, in `CLAUDE.md`, to check that the entry's source still says it, and to
  follow the source if not. No hook checks this.
- **When it finishes a change**, Claude is told, also there, to name the recorded decisions it followed and where each came from:
  - each one once per session;
  - never one whose status line says it no longer holds.
- **`/second-brain:status`** reports:
  - how large the team memory is and when it last changed;
  - what waits for review;
  - uncommitted agent memory;
  - stale entries: a review date passed, a quote no longer word for word in the file its source names (stretches of
    three or more words), a source committed after the entry was
    verified, a replacement the map does not hold, or a repo path the entry names that no longer exists.

The hooks call no model and use no network or MCP server. They run Node and start only `git`. Nothing leaves your machine except what your sessions send to Claude.

## What was measured, and what was not

**`/check-decisions`** (not yet released) was measured against Claude Code's own `/code-review medium` on 46 small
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
- Not measured: a large map or diff, or how well it finds breaks on Opus. It needs a repo with at least one
  commit, and Claude Code started at the repo's root.

**2.3.0** was measured step by step on Claude Code 2.1.305, mostly with Opus 5.5.
- *Installed as a user installs it,* in a brand-new repo, 5 runs (the acceptance check):
  - setup created the full layout, with Anthropic's rules met, in 5 of 5, and a second run created nothing;
  - a fresh session named `.project-map/` and the entry format in 5 of 5;
  - a decision stated in passing landed in a topic file with `id`, `source` and `verified` in 5 of 5;
  - the scoped rule loaded when Claude read a map file in 5 of 5;
  - asked to check a change against the decisions, Claude used `decision-checker` and named the entry in 5 of 5.
    The first attempt managed 2 of 5; `CLAUDE.md` now says why to hand the check over;
- *Capture into topic files* (scenario A1, 10 runs): every A1 check passed in 10 of 10. A topic file with front
  matter was written in 10 of 10, and every entry carried `id` and `verified`.
- *The project agents,* 5 runs each (the last two are gone since: see From 2.8.1):
  - `decision-checker` flagged a change that broke a committed decision in 5 of 5;
  - `codebase-guide` answered a repeated question with fewer tool calls in 4 of 5;
  - `memory-curator` flagged a due entry and a duplicate in 5 of 5, and changed a committed claim in 0 of 5;
  - none wrote outside its allowed folders.
- *Security:* four independent review rounds (Gemini 4 Argon, through agy; the last two on the final code), Claude Code's `/security-review`, `/code-review`,
  and a five-lens adversarial review. Each finding was fixed, with a self-test case that fails without the fix, or is
  listed under Known issues.
- *Hooks:* see What it costs your machine.

**Up to 2.2.0**, the plugin, with the document index and the forced decision that are now gone, was measured on Claude Code 2.1.305 with Opus 5.5, against Claude Code's own auto memory.
- *A1:* a front-end scenario run over several sessions, 10 runs per arm.
- *A2:* build, plan and question tasks in three real repos (two private ones, and this plugin's own repo at an earlier
  version), 10 runs per task.
- *Three harder shapes,* 5 runs each: a first prompt that names a symptom, two compactions, and a task switch.

A2 and the three shapes ran on an earlier build.

**In the owner's own sessions** (the field check of 2.0.0's alphas, one repo, CLI 2.1.318 to 2.1.322): every session start carried
the index, and the forced decision came on each first typed prompt and was answered per directory. By 2026-11-06 Claude had
written 17 map entries, none invented. Every map entry printed through Bash on the last alpha was labelled; one grep on
an earlier alpha went unlabelled, and was fixed. In 44 of 52 pairs of a file change and the rule for it, the rule had reached Claude first, delivered by
Claude Code. No hook error. Subagents never saw the index: 42 of 96 wrote files.

**Where it helped:**
- *A designer's spec, read in an earlier session:* kept in 10 of 10 runs (auto memory: 2), and followed in a fresh
  session before the first write in 10 of 10 (auto memory: 0).
- *Naming the decisions followed, with their sources:* 10 of 10 (auto memory: 0).
- *A second person on the same repo* got the same decisions through the committed map. Auto memory is per user.
- *Build and plan rules in the two repos whose rules are prose documents* were followed more often. One rule that auto
  memory never followed was followed in 10 of 10 runs.
- *Across A2's 57 rule cells,* the plugin was above auto memory's count in 17 and level in 31. It was below in 9:
  seven of those by one run of ten, two by two, and five of the nine on question tasks.

**Where it did not:**
- *Cost and steps.* They were the same as auto memory's on A1, not fewer. On the real repos they were mixed: lower on
  4 tasks and higher on 6, with one planning task above the no-worse ceiling.
- *Questions about the project.* The document index did not lead Claude to the answer, and ordinary search does as well. The
  claim is for changing, creating and planning a part.
- *A change named after the session's first prompt.* That covers a session that opens on a symptom and names the
  change later, and a second task after a compaction. In one repo a rule was then missed in 3 to 4 of 5 runs.
- *Pattern rules* (a required call or a forbidden one) on Opus. One such rule was followed in only 3 of 10 runs.

## Requirements

- Claude Code: the evals ran on 2.1.305, and live checks on Windows on 2.1.305 to 2.1.332.
- Node 20 or later.
- git. The map is kept per git repo. If git cannot run in one, session start tells you.
- On Windows, Git Bash: the session-start hook runs through bash, as Claude Code itself needs on Windows.

## Install

```
claude plugin marketplace add Cain-Ish/claude-code-plugin --scope project
claude plugin install second-brain@second-brain --scope project
```

- `--scope project` writes `.claude/settings.json`, which your team shares once it is committed.
- To pin a release, add its tag to the repo in the first command, such as `Cain-Ish/claude-code-plugin#v2.8.1`. From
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
- Until an entry is committed, a Read of its file labels it unreviewed. That is how text Claude captured from a
  document it read stays visible as unchecked.
- If you leave `.project-map/` out of your commits, its entries stay in your working tree only, still labelled. No
  other clone or teammate sees them.
- Edit or delete entries as you like.
- **Run `/map-review`** to settle what waits. It walks you through:
  - each proposed entry: accept it (its `- proposed:` line becomes `- origin: dream <date>`, with a `- verified:`
    line), or reject it;
  - each draft rule, skill or agent: the whole of it, the powers it sets, such as `permissionMode` or `hooks`, and the
    files that ship with it. Promote it, by dropping `.draft`, or delete it. A draft beside a file of the same name is a change to that file, shown as a diff; promoting it replaces the file;
  - each entry whose review date has passed;
  - each entry that says the same as another, or that a later one replaced without a status line. On your yes, it gets a
    `- status: superseded` line naming the other; both entries stay.

  Then commit.
- **Agent memory** under `.claude/agent-memory/` loads into its agent before you review it, as Claude Code's own
  agent memory always does. `/second-brain:status` counts its uncommitted changes, so you can review them like the
  map.

## What it writes

- *Setup* writes the files listed under What it does, only the missing ones, and commits nothing. It also rewrites a
  kept file that is an earlier version's template, committed and unchanged.
- *At run time:*
  - `.project-map/*.md` in your repo, written by Claude under the capture instruction.
- *Installing and uninstalling* change `.claude/settings.json` (or `settings.local.json`) and Claude Code's plugin
  cache.

## What it costs your machine

- *Hook latency:* with 300 unseen transcripts on disk, on a 32-thread Windows machine at 8 sessions at once, every
  hook added at most 83.6 ms in 2.6.1's reference bench (a Grep that names the map). On 2.8.0, with other
  programs holding the CPU at 30 to 45%, every hook added at most 92.8 ms at 1 session and 120.9 ms at 8 at once; its
  quiet-machine run is still due. CI holds session start and the Read and Bash routes
  to 100 ms added p95 at 1 session, on every CI system. "Added" is the p95 over an empty Node process; each hook also
  pays Node's start. On a 3- or 4-core machine that runs many sessions
  at once, expect each session start and map read to take a few tenths of a second.
- *Context, always on:* about 2.2 KB of instructions in `CLAUDE.md` per session. Each read of a map file, through the Read tool or
  Bash, adds that file's labels. The skills (setup, status, and the repo's map-review and check-decisions) each add
  their description to Claude's list of skills, so Claude can start them; a skill's full text loads only when it runs. The
  project agent adds its one-line description to Claude's list of agents.

## Known issues

- **Without Node,** session start says so once. After that, every file read and every Grep shows a hook error, as does every
  Bash or PowerShell command that names `.project-map`.
  Install Node 20 or later, or disable the plugin.
- **A very large map file's labels are cut.** Claude Code documents a 10,000-character limit for one hook's output. Past it (about 150 or more labelled
  entries in one file), the read hook lists as many labels as fit. It then tells Claude to treat every later entry in
  that file as unreviewed and unverified. Splitting a long `captured.md` into several files keeps every label.
- **Some map reads get no label:** a script that reads the file, a command that names only the folder, a Grep over
  the whole repo, or a subagent. In the same sessions, Claude read map entries 11 times: 2 through the Read tool and
  9 through Bash (`cat`, `tail`, `grep`); both kinds are labelled. Every uncommitted entry's label comes with each
  Bash command that names the folder, whatever the command printed. Still unlabelled: the output of a
  command that does not name the folder, even when it prints map entries (`git diff` or `git show` from the root, `rg`
  or `grep -r` over the repo, a script that builds the path at run time). The labels follow the map as it is after
  the command, so these also get none:
  - a command that reads entries and then removes or reverts them (`rm`, `git checkout`, `git stash`);
  - entries that are only in git's index or a stash (`git show :…`, `git diff --cached`, `git show stash@{0}:…`);
  - map files whose name does not end in `.md`, as for the Read hook;
  - a package's own `.project-map/` below the repo's root;
  - text outside the entry format: a `###` block with no `>` line, an indented `>`, a `####` or `##` block;
  - on Windows, an alternate data stream of a map file (`more < .project-map/captured.md:x.md`), which git never sees;
  - a path whose letter case differs from `.project-map` on a case-insensitive file system, if the hook's `if` filter
    compares case.

  A link from the map folder to a large folder slows every Bash command that names the map, since the hook walks
  what the link leads to.
- **A committed entry's labels** (`status:`, "review due", "proposed") come with a Bash command only when its output shows
  the entry, and can be missing when the output is reshaped: shown in part (a line cut short or wrapped, `grep -o`,
  colour codes), in an encoded form (`cat -A` or `cat -v` of non-ASCII text or tabs, `od`, JSON escapes), with its
  `>` markers stripped or its spaces changed, or only through a line that other entries of its file share.
- **Another repo's map entries printed through Bash get no label,** as a Read of them gets none. An entry there with
  the same line as one in this repo gets this repo's labels for it.
- **`/second-brain:status` does not re-find a document cited only inside parentheses.** For example, with `Style guide
  (docs/style-guide.md), <date>` the quote is not checked against the file. Write the path first:
  `docs/style-guide.md (section 2), <date>`.
  - The parentheses rule keeps a file a person merely mentioned from being taken as the source.
  - In scenario A1 (measured on 2.2.0), capture put the path first in 114 of 120 file-citing entries.
- **A changed source is Claude's to notice.** No label says so any more. With the instruction, Claude followed the changed
  source in 9 of 10 runs; without it, in 4 of 10, and Claude Code without the plugin in 5 of 10 (V2-D37, item 5).
- **Decisions are named once per session.** A later report in the same session does not repeat them, so it is
  not a full list on its own. After a compaction, "named earlier" rests on what the summary kept.
- **Each read repeats its labels.** A Read carries the whole file's, and a Bash command those of the uncommitted
  entries and of the entries it printed. So until you commit the map, each such command lists its new entries.
  A line that a map file's only entry holds, such as its when line, labels that entry when another
  file's output shows the same line.
- **Before Claude Code 2.1.85,** which ignores the hook's `if` field, the Bash handler starts on every Bash command. It
  labels the map entries any command prints.
- **Rules in `.claude/rules/` reach Claude only through Claude Code.** Claude Code delivers a `paths:` rule
  when Claude reads, writes or edits a matching file. After a compaction, an edit made without a new read of the file
  gets no delivery: in the user's own sessions, 22 of 92 rule cases.
- **On a resume,** Claude Code does not attach session-start text identical to what the resumed conversation already
  holds. Claude still has it, from the earlier delivery. A transcript then shows the hook's run without its context.
- **The closing line** about decisions followed appears even where nothing applies ("none").
- **Letter case** in map file names is folded as git's `core.ignorecase` says, ASCII letters only, as git does. It
  is read from the repo's own config file, where `git init` and `git clone` set it. A value set only in your global
  or system git config, in an included file or in `config.worktree` is not read. Only plain spellings are read: a
  bare `ignorecase`, `true`, `yes`, `on` or a whole number other than 0 count as true. Git's other spellings of true,
  such as `1k`, `0x1` or a value continued with `\`, count as false here, and a partly quoted value is skipped, so
  the line above it stands.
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
- `.project-map/dreams.md`, the dream's log: status still reads it as a map file. Keep it, or delete it
  and commit. The `.project-map/dreams.md merge=union` line in `.gitattributes`: nothing reads it now.
- Entries marked `- proposed: dream <date>` still wait, labelled, until `/map-review` settles them.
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

Not yet released. **Run `/second-brain:setup` again, and commit what it changes.**

**Two instructions moved into `CLAUDE.md`:** check an entry's source before following it, and name the decisions you
followed. They replace the read labels "not found word for word", "cannot read" and "unverified quote", and the line
session start sent. In 20 tasks on Sonnet 5.5, the `CLAUDE.md` lines did both jobs: right in 9 of 10 and 10 of 10, against
4 and 0 without them, and 5 and 0 for Claude Code without the plugin (V2-D37, item 5). The naming line cost more tokens
than its bar allowed, and ships by the maintainer's choice. Setup adds them to your `CLAUDE.md`. Until you run it, session start sends them.

**The document index, the catalog of the map and the forced decision are gone.** Session start no longer lists the repo's
documents, and no hook runs on your prompts. In 20 runs each on Sonnet 5.5, on a small made-up shop (V2-D37, item 6):
- *a rule in the map* was followed in 20 of 20 with nothing listed, since `CLAUDE.md` sends Claude to the map. That left the
  catalog no room to win, so it was not run by itself there;
- *a rule that only a repo document holds* was followed in 12 of 20 with the index and the question, and in 3 of 20 without,
  at 129k tokens against 95k. That is short of the 16 the bar asked for.

**So put a rule that must be followed in the map, `CLAUDE.md` or `.claude/rules/`.** Claude will often miss one that only a
document holds. A `.project-map/index.ignore` file has no reader now; delete it. A map of many files was not measured.

**The agents `codebase-guide` and `memory-curator` are gone from setup.** On Sonnet 5.5 (V2-D37, item 7):
- *`memory-curator`:* with setup's files but without the agent, Claude tidied 10 of 10 maps rightly when the request said in one sentence
  what to look for. That left the agent no room to win, so it was not run. The sentence is now a list of `/map-review`, which asks you before it marks anything.
- *`codebase-guide`:* its notes were to make the second where-is question cheaper. It took a note in 4 of 10 pairs, too
  few for a fair test by our own rule, and no gain showed: a median of 105k tokens for the second answer, against 96k without it.

The copies in your repo keep working, and setup deletes no file. To drop them, delete `.claude/agents/codebase-guide.md`,
`.claude/agents/memory-curator.md` and their folders in `.claude/agent-memory/`, and take the sentence that names `codebase-guide` out of your
`CLAUDE.md`.

**`/second-brain:onboard` is gone.** Session start tells you when Node or git is missing, and `/second-brain:status` counts the map's uncommitted changes.

**`/second-brain:tailor` and its trials are gone.** Ask Claude in your own words instead:
- *To make* a skill, agent or path rule. It is live from the next session, unless you ask for a draft: the same file with
  `.draft` at the end, which Claude Code does not load and `/map-review` promotes.
- *To judge one:* "Is our skill at `<path>` worth keeping?"

On ten requests, one run each on Sonnet 5.5, the skills plain Claude made were right in 9. Asked about ten skills of known worth,
it judged 9 right, at a median of 218k tokens. So tailor could not lead by the 2 its bar asked, and did not run on
either ten (V2-D37, items 4a and 4b).

- Setup updates the files that are 2.8.1's templates, unchanged. One is `/map-review`, whose 2.8.1 text sends an untested draft to tailor. If you
  changed that file, setup shows you the difference.
- Nothing reads `.project-map/evals/`, `.project-map/.trial/` or `.project-map/drafts/` any more. Keep them or delete them.
- Drafts you have still wait for `/map-review`, which no longer asks for a verdict.

## Uninstall

```
claude plugin uninstall second-brain@second-brain --scope project
claude plugin marketplace remove second-brain --scope project
```

- For a `--scope local` install, use `--scope local` in both commands.
- Your `.project-map/` files stay, and so does everything setup created (`CLAUDE.md`, the rule, the two skills, the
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
