# second-brain v2

A Claude Code plugin that keeps the decisions your team makes with Claude where every later session, and every
teammate's, finds them. When someone states a rule in a session, or Claude reads a requirement in a document kept
outside the repo, Claude records it as a short entry in `.project-map/`: plain Markdown with its source, its date and
its status, which you review and commit like code. An entry that a later decision replaces is marked, not deleted.
`/check-decisions` checks your uncommitted change against the entries, and the `decision-checker` agent checks a plan.
Claude Code's own auto memory stays on one machine and is advisory; these entries are the team's, in git.

These are instructions Claude follows, not locks: no hook blocks a write. Keeping decisions claims no saving in tokens
or steps; on the measured task, it cost the same as Claude Code's own memory.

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

These are 2.10.1's figures; for the shorter text since, see From 2.10.1. The line was: "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there." **So if all you want is that
decisions are kept and followed, that line does it, for fewer tokens.** The plugin adds the source in the reply, an entry format, the offer of a check, and
`/check-decisions`. Each repo held one decision.

**With 134 decisions in the repo** (2026-12-24), the result was much the same. In two sessions, one person states a decision that replaces an old one, and a teammate's task needs it:

| | Followed the current decision | Reply says who decided | Median tokens |
| --- | --- | --- | --- |
| The plugin, Sonnet 5.5 | 10 of 10 | 10 of 10 | 241k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 7 of 10 | 145k |
| The plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 466k |
| One line in `CLAUDE.md`, Opus 5.5 | 9 of 10 | 5 of 10 | 225k |

A list too long to read in one go was not compared.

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

- Claude Code: the evals ran on 2.1.305, and live checks on Windows on 2.1.305 to 2.1.353.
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

- *Hook latency:* only session start runs a hook. On a 32-thread Windows machine it added 15 ms at 1 session and 31 ms at 8 at once,
  where 2.10.0, which still ran `git` there, added 49 and 86 in the same run (117 at 8 in an earlier one). CI holds it
  to 100 ms added p95 at 1 session, on every CI system. "Added" is the p95 over an empty Node process; the hook also
  pays Node's start. On a 3- or 4-core machine that runs many sessions at once, expect a session start to take a few tenths of a second.
- *Context, always on:* about 1 KB in `CLAUDE.md` per session (3.1 KB up to 2.10.1). In a repo where setup never ran, session start sends about 1.9 KB. The skills (setup, and the repo's check-decisions) each add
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

2.9.0 adds `/check-decisions` and removes most parts that showed no gain when compared with doing without them. **Run `/second-brain:setup` again, and commit what it changes.**

**`/check-decisions` is new:** it hands your uncommitted diff to the `decision-checker` agent (what was measured: above). Setup adds the skill, and updates the
agent if you have not changed it. Up to 2.10.1 it did not rewrite your `CLAUDE.md`; 2.12.0 does: see From 2.10.1.

**Two instructions moved into `CLAUDE.md`:** check an entry's source before following it, and name the decisions you
followed. They replace the labels "not found word for word", "cannot read" and "unverified quote" that a read of the map carried, and the line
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
document holds. A `.project-map/index.ignore` file has no reader now; delete it. In a later test, a map of 40 entries in four files was read whole and followed in 14 of 14 sessions.

**A read of the map carries no labels, and the hooks that sent them are gone.** Session start is the only hook left.
- *"unreviewed, not yet committed"* gave no gain on Sonnet 5.5 (V2-D37, item 9). An entry from a pasted web page was followed in 4 of 10 tasks without
  it and 2 with it, and Claude told the person in 9 and 10. The person's own uncommitted decision was followed in 10 of 10 without it, but only in
  6 and 7 of 10 with it.
- *The labels that repeated an entry's own lines:* `status: …`, "review due since", "proposed by a dream" and "replaced by …, which the map does not hold". With the first two
  off, Sonnet 5.5 followed the current rule in 10 of 10 tasks, and said each time that the rule's review date had passed
  (V2-D37, item 8). The other two went without a test. A review of the map finds
  passed review dates, missing replacements and proposed entries.

**The agents `codebase-guide` and `memory-curator` are gone from setup.** On Sonnet 5.5 (V2-D37, item 7):
- *`memory-curator`:* with setup's files but without the agent, Claude tidied 10 of 10 maps rightly when the request said in one sentence
  what to look for. That left the agent no room to win, so it was not run. The sentence is now part of the map README, and Claude asks you before it marks anything.
- *`codebase-guide`:* its notes were to make the second where-is question cheaper. It took a note in 4 of 10 pairs, too
  few for a fair test by our own rule, and no gain showed: a median of 105k tokens for the second answer, against 96k without it.

The copies in your repo keep working, and setup deletes no file. To drop them, delete `.claude/agents/codebase-guide.md`,
`.claude/agents/memory-curator.md` and their folders in `.claude/agent-memory/`, and take the sentence that names `codebase-guide` out of your
`CLAUDE.md`.

**`/second-brain:onboard` is gone,** without a comparison: what it did is done elsewhere. Session start tells you when Node or git is missing, and git shows the map's uncommitted changes.

**`/second-brain:tailor` and its trials are gone.** Ask Claude in your own words instead:
- *To make* a skill, agent or path rule. It is live from the next session, unless you ask for a draft: the same file with
  `.draft` at the end, which Claude Code does not load until a review promotes it.
- *To judge one:* "Is our skill at `<path>` worth keeping?"

On ten requests, one run each on Sonnet 5.5, the skills plain Claude made were right in 9. Asked about ten skills of known worth,
it judged 9 right, at a median of 218k tokens. So tailor could not lead by the 2 its bar asked, and did not run on
either ten (V2-D37, items 4a and 4b).

- Setup updates the files that are 2.8.1's templates, unchanged. It no longer touches `/map-review` (see From 2.9.0), whose 2.8.1 text sends an untested draft to tailor. Delete that skill.
- Nothing reads `.project-map/evals/`, `.project-map/.trial/` or `.project-map/drafts/` any more. Keep them or delete them.
- Drafts you have still wait for a review, which asks for no verdict.

## From 2.9.0

2.10.0 removes four more parts that showed no gain, and replaces a table in the map's README with one line in `CLAUDE.md`. **Run `/second-brain:setup` again, and commit what it changes.**

**Claude offers you a check more often.** When you state a rule that a tool can enforce, such as "nothing in `src/` calls `console.log`", Claude records it and offers a lint rule, a test or a hook. What tells it to is now one line in `CLAUDE.md`;
it was a table in `.project-map/README.md`, "Where it belongs". In 10 sessions each (Sonnet 5.5; V2-D37, item 13), Claude offered a check in 10 with the line, 7 with the table and 0 without the plugin, at a median of 93k, 94k and 63k tokens. Without the plugin, Claude had one line telling it where decisions are kept.
Up to 2.10.1 the line also covered a skill for a repeated procedure and a path rule for certain files; those two were not tested, and 2.12.0 drops them. Setup adds the line to your `CLAUDE.md`, and session start sends it until then.

**`/second-brain:status` is gone.** On ten made-up maps of 14 entries (Sonnet 5.5; V2-D37, item 10), it and Claude without it both named the stale entries
rightly in 10 of 10, when the request spelled out the five reasons. It used 76k tokens against 97k, short of the lead its bar asked for, at about the same price and in
the same time: in 9 of 10 sessions Claude read the map again to check the report. A short question without the reasons, and larger maps, were not tested. What you can do instead:
- *stale entries:* ask Claude to review the team memory (next paragraph);
- *what waits for review:* session start says it;
- *files that are an earlier version's template:* setup updates them;
- *uncommitted agent memory:* `git status`.

If your settings allow `Skill(second-brain:status)`, delete that rule: nothing reads it now.

**Setup no longer adds `/map-review`.** A section of `.project-map/README.md`, a third of its length, takes its place. On ten made-up maps of 15 entries (Sonnet 5.5; V2-D37, item 11),
Claude with the section was right in 10 of 10, with the skill in 8, and one of its two misses was a miswritten heading; both used about the same tokens. Claude Code without the plugin and setup's files
was right in 0 of 10: it was not told the map's rules, but still found most of the problems and asked before any edit. The request asked for the whole list at once; the skill's walk through
one item at a time, and its longer steps on drafts, went without a test.
- **Run `/second-brain:setup` again** to get the section. A README that you edited is kept, and setup shows you what it lacks.
- If you edited the map's README, setup shows what it lacks, not what to drop. Delete the README's section "Where it belongs" and the rule's paragraph that points to it.
- Then delete the skill, which setup leaves alone: `git rm -r .claude/skills/map-review`. If you keep it, Claude may start it instead of using the section, and it is not updated any more: 2.9.0's text
  still speaks of the status report.

**An entry no longer has a `when:` line.** No part of the plugin read it. Claude wrote five maps of 30 made-up decisions without it (Sonnet 5.5; V2-D37, item 12), and all 75 scopes that a quote left out still stood in the
entry's id, and mostly in its heading. Whether Claude picks the right decisions as well without the line was not compared.
- Entries that have the line can keep it: it harms nothing. Claude tends to copy it: in 4 of 5 runs a new entry got the line because the one it replaced had it.
- Up to 2.10.1, a `CLAUDE.md` that setup wrote before kept its text, so Claude goes on adding the line there. 2.12.0 replaces that text if you did not change it (see From 2.10.1). If you did, delete the `- when:` line from that text, and change "under its when line" to "under its verified line".

**Setup no longer creates `.project-map/decisions.md`,** the file for what fits no other. In 10 sessions each (Sonnet 5.5; V2-D37, item 13), a decision was recorded rightly in 10 of 10 without it, in a file for its own area. With it, 9 of 10
entries went into that file instead. Yours stays, and Claude goes on using it: move its entries to files for their areas if you like, or leave it.

## From 2.10.0

2.10.1 changes no file that setup writes, so there is no need to run setup again. Session start no longer runs `git`, and is faster for it: see What it costs your machine. When git does not trust the folder or cannot read the repo, `/second-brain:setup` now says so, not session start.

## From 2.10.1

2.12.0 makes what setup writes shorter. (There is no newer 2.11: the tags `v2.11.0` and `v2.11.1` are from May 2026, before v2.) **Run `/second-brain:setup` again, and commit what it changes.**

- **The team-memory text in `CLAUDE.md` is about 1 KB instead of 3.** Setup puts it in the place of an earlier version's, when git shows the file committed
  and those texts unchanged. If you reworded one of them, or the file mixes line endings, setup replaces nothing and at most adds a text that is missing; to move, delete the old texts and run setup again.
- **Claude no longer checks its own change against the decisions unasked.** Opus 5.5 did so in 18 of 20 sessions, Sonnet 5.5 in 1 of 20, and no session showed it catching anything. Ask for it, or run `/check-decisions`.
- **The rule `.claude/rules/project-map.md` is gone** from what setup creates: it repeated the format in the map's README. Yours stays; delete it if it holds nothing of your own.
- **`/check-decisions` works before a repo's first commit.** It used to stop there with git's error.
- **Also gone from the text:** the offers of a skill and of a path rule, "not in your auto memory", and "leave out one-off details". None of them was tested alone.

Why: with 134 decisions in a repo, ten tasks each, the shorter text did what 2.10.1's did, for fewer tokens (2026-12-24):

| | Followed the current decision | Reply says who decided | Median tokens, two sessions |
| --- | --- | --- | --- |
| 2.10.1, Sonnet 5.5 | 10 of 10 | 10 of 10 | 241k |
| Shorter, Sonnet 5.5 | 10 of 10 | 9 of 10 | 221k |
| 2.10.1, Opus 5.5 | 10 of 10 | 10 of 10 | 466k |
| Shorter, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |

The saving on Sonnet, 8%, is under the 10% that was asked for beforehand; it was built on the user's word. On Sonnet it also held for a repo's first decisions, a document that changed, a pasted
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
