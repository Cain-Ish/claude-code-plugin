# second-brain v2

A Claude Code plugin that keeps the decisions your team makes with Claude where every later session, and every
teammate's, finds them. When someone states a rule in a session, or Claude reads a requirement in a document kept
outside the repo, Claude records it as a short entry in `.project-map/`: plain Markdown with its source, its date and
its status, which you review and commit like code. An entry that a later decision replaces is marked, not deleted.
`/check-decisions` checks your uncommitted change against the entries, and the `decision-checker` agent checks a plan.
Claude Code's own auto memory stays on one machine and is advisory; these entries are the team's, in git.

These are instructions Claude follows, not locks: no hook blocks a write. Keeping decisions claims no saving in tokens
or steps; on the measured task, it cost the same as Claude Code's own memory.

Around that core it ships:
- `/second-brain:setup`, which adds what the core needs to a repo: a short `CLAUDE.md`, a rule scoped by `paths:`, a
  review skill, `/check-decisions`, three project agents with project memory, and `.project-map/`;
- at every session start, an index of the repo's own documents and a catalog of `.project-map/`, and at the first
  prompt, an instruction to say which of those documents bear on the task and to read them before changing anything.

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
    The section ends with the capture instruction, so a teammate without the plugin keeps decisions too (V2-D37, item
    2); setup adds it to a file that has the section but not the instruction, on the same terms.
  - `.claude/rules/project-map.md`: the entry format. Its `paths:` load it only when Claude touches a map file.
  - `.claude/skills/map-review/`, which you run to promote drafts, settle entries due for review, and accept or
    reject entries marked `- proposed: dream`. Claude may also start it when proposals, drafts or due entries wait and
    you agree to review them.
  - `.claude/skills/check-decisions/`: `/check-decisions` hands your uncommitted diff to the `decision-checker` agent.
    Claude also runs it when you ask, in your own words, whether a change fits the team's decisions.
  - Three project agents with `memory: project`:
    - `decision-checker` checks a change or plan against the recorded decisions;
    - `codebase-guide` answers where-is and how-do-we questions;
    - `memory-curator` flags due and duplicate entries, and changes no committed claim (checked once: S8, 0 of 5 runs
      wrote outside its folder).
  - `.project-map/README.md` and a first topic file `decisions.md`. The README's table "Where it belongs" tells Claude the home of each
    kind of knowledge. A rule a tool can enforce, a repeated procedure, or a rule for certain paths still becomes an
    entry, and Claude also offers you a check, a skill or a path rule. It never makes one live by itself.

  It warns when Claude Code's auto memory is off, since the agents' memory then does nothing. Its report names the
  branch it wrote on and any uncommitted work that was already there, lists the files you kept that differ from this
  version's templates because you changed them (Claude offers their new lines), and says where the agents keep their
  notes.
- **At session start**, and again after `/clear`, a resume, a fork or a compaction, Claude gets two things:
  - an index of the repo's documents, by directory: every tracked `.md`, `.mdx`, `.markdown`, `.txt` and `.rst`
    file, except in the folders or glob patterns listed one per line in `.project-map/index.ignore`, plus every Markdown file in `.project-map/`, even one that is not committed or that `.gitignore` excludes.
    Files under the root's `.claude/rules/` are left out: Claude Code loads those itself, at launch or, for a rule
    with `paths:`, when Claude reads, writes or edits a matching file. Once a map file has `name` and `description`
    front matter, the map's line becomes a catalog: each topic file with its description and its counts of entries,
    entries due for review and proposals;
  - a short instruction to keep the project's decisions in `.project-map/`, unless `CLAUDE.md` or `.claude/CLAUDE.md`
    already holds it.

  At session start and after `/clear`, not after a resume or a compaction, you also see these lines when they apply:
  - *waiting for review:* drafts, and entries marked `- proposed: dream`;
  - two lines that only 2.7.0's leftovers can cause: see From 2.7.

  Claude's first start of each of the plugin's skills asks your permission; to allow them in advance, add rules such
  as `Skill(second-brain:status)` to your settings.
- **At the first prompt you type** after any session start (a new session, `/clear`, a resume, a fork or a
  compaction), Claude is told to state for each document
  directory whether it bears on the task (yes or no), and to read the yes ones before it changes anything. A
  background subagent's report or another Claude session's message does not count as that prompt.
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
  - an entry whose source names a repo file has each stretch of three or more words in its quote checked against that
    file now. A file named only inside parentheses that pair, as in `the PM (after reading docs/x.md)`, is not taken as
    the source. Write a document's path first: `docs/x.md (section 2), <date>`. If the file is missing, or a stretch is not there word for word, the label says so, and a file that
    cannot be read gets a label too. Shorter quotes, or stretches between ellipses, are not checked, and get no
    label once committed;
  - an entry whose source names no repo file, such as a person's words, is labelled "unverified quote", with its
    capture date. The labels say what that means;
  - if the map file itself cannot be read, one label says to treat every entry in it as unreviewed and unverified;
  - "proposed by a dream <date>, not yet accepted", until review accepts it;
  - "review due since <date>", once the entry's `review` date has passed;
  - "replaced by <id>, which the map does not hold", when a status line points to an id that no map file holds.

  When the hook cannot see all of a command's output (a command run in the background, or output past Claude Code's
  limit, which it saves to a file), it gives every map file's labels. A Grep whose path or glob names the folder, and a
  PowerShell command that names it, get the same labels. Reads by subagents, and the output of a command that
  does not name the folder, are not labelled: see Known issues.
- **When it finishes a change**, Claude is told to name the recorded decisions it followed and where each came from:
  - each one once per session;
  - never one whose status line says it no longer holds.
- **`/second-brain:tailor`** runs when you invoke it, or when you ask Claude to test an agent, skill or path rule here.
  To make one, ask Claude in your own words: tailor no longer makes them (see From 2.8.1).
  - `/second-brain:tailor cases <path>` writes the case file for a skill, agent or rule under `.claude/`, a `.draft` file or
    a live one: three or more cases, one where it should not be used, and a check script for each.
  - `/second-brain:tailor show <name>` prints what a trial would run: the cases, the artifact's front matter and command
    lines, the files beside a draft, each check script, and a line for you to type with `!`. Nothing runs until you type
    that line, so a model cannot start a trial. It also names each power it sets (`permissionMode`,
    `hooks`, `mcpServers`, a skill's `allowed-tools`, an agent's memory outside the repo) and what it lets the sessions
    do, as it does for a case that lists `Bash` or `PowerShell` with no pattern.
  - The trial runs each case 3 to 5 times, with the artifact and without it, each time in a copy of your last commit
    outside the repo, one headless `claude -p` session at a time, with only the case's tools and every hook off. Your
    check scripts decide each pass; no model judges. The verdict ("helps", "adds nothing", "hurts", "mixed", or "not
    judged" when a session failed) lands in `.project-map/.trial/<name>.json`, git-ignored. A case counts as better or
    worse only by half its runs, so one lucky pass does not decide. `/map-review` shows the verdict before you promote
    the draft.
  - Each session costs usage. A trial is not a sandbox: a case that lists `Bash` can reach other folders, so list it
    only when the task needs it.
- **`/second-brain:status`** reports:
  - how large the team memory is and when it last changed;
  - what waits for review;
  - uncommitted agent memory;
  - stale entries: a review date passed, a quote no longer in its source, a source committed after the entry was
    verified, a replacement the map does not hold, or a repo path the entry names that no longer exists.
- **`/second-brain:onboard`** checks Node and git, sizes the index, and says how many map files are not committed.

The hooks call no model and use no network or MCP server. They run Node and start only `git`. The trial is the one part that starts Claude Code sessions
of its own, only from the line you type. Nothing leaves your machine except what your sessions send to Claude.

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
- *The project agents,* 5 runs each:
  - `decision-checker` flagged a change that broke a committed decision in 5 of 5;
  - `codebase-guide` answered a repeated question with fewer tool calls in 4 of 5;
  - `memory-curator` flagged a due entry and a duplicate in 5 of 5, and changed a committed claim in 0 of 5;
  - none wrote outside its allowed folders.
- *Security:* four independent review rounds (Gemini 4 Argon, through agy; the last two on the final code), Claude Code's `/security-review`, `/code-review`,
  and a five-lens adversarial review. Each finding was fixed, with a self-test case that fails without the fix, or is
  listed under Known issues.
- *Hooks:* see What it costs your machine.

**Up to 2.2.0**, the plugin was measured on Claude Code 2.1.305 with Opus 5.5, against Claude Code's own auto memory.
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
- *Questions about the project.* The index did not lead Claude to the answer, and ordinary search does as well. The
  claim is for changing, creating and planning a part.
- *A change named after the session's first prompt.* That covers a session that opens on a symptom and names the
  change later, and a second task after a compaction. In one repo a rule was then missed in 3 to 4 of 5 runs.
- *Pattern rules* (a required call or a forbidden one) on Opus. One such rule was followed in only 3 of 10 runs.
- *Subagents* do not see the index.

## Requirements

- Claude Code: the evals ran on 2.1.305, and live checks on Windows on 2.1.305 to 2.1.332.
- Node 20 or later.
- git. Outside a git repo the index is empty.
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
- `/second-brain:onboard` reports what the index holds.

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
  - each draft rule, skill or agent: its trial verdict first (stale when the draft, its cases, its check scripts or
    the files beside it changed, or a file was added there, since; untested when there is none), then the powers it sets,
    such as `permissionMode` or `hooks`, and the files that ship with it. Only a draft with a current verdict is offered
    for promotion, by dropping `.draft`; an untested or stale one gets the line that tests it. Or delete it. A draft
    beside a file of the same name is a change to that file, shown as a diff; promoting it replaces the file;
  - a live skill, agent or rule whose own trial says "adds nothing" or "hurts": an offer to remove it, done only on
    your yes;
  - each entry whose review date has passed.

  Then commit.
- **Agent memory** under `.claude/agent-memory/` loads into its agent before you review it, as Claude Code's own
  agent memory always does. `/second-brain:status` counts its uncommitted changes, so you can review them like the
  map.

## What it writes

- *Setup* writes the files listed under What it does, only the missing ones, and commits nothing. It also rewrites a
  kept file that is an earlier version's template, committed and unchanged.
- *At run time:*
  - `.project-map/*.md` in your repo, written by Claude under the capture instruction;
  - one empty marker file per session in the OS temp folder (`project-map-<session>.pending`). The session's first
    prompt removes it, so a session that ends before any prompt leaves its marker behind.
- *Installing and uninstalling* change `.claude/settings.json` (or `settings.local.json`) and Claude Code's plugin
  cache.

## What it costs your machine

- *Hook latency:* with 300 unseen transcripts on disk, on a 32-thread Windows machine at 8 sessions at once, every
  hook added at most 83.6 ms in 2.6.1's reference bench (a Grep that names the map). On 2.8.0, with other
  programs holding the CPU at 30 to 45%, every hook added at most 92.8 ms at 1 session and 120.9 ms at 8 at once; its
  quiet-machine run is still due. CI holds session start, the prompt hook and the Read and Bash routes
  to 100 ms added p95 at 1 session, on every CI system. "Added" is the p95 over an empty Node process; each hook also
  pays Node's start. On a 3- or 4-core machine that runs many sessions
  at once, expect each session start and map read to take a few tenths of a second.
- *Context, always on:* 1,794 B (the capture instruction) and 304 B per session plus the index (2 to 6
  KB in the tested repos), and 227 B for each forced decision. Each read of a map file, through the Read tool or
  Bash, adds that file's labels. The skills (setup, status, tailor, and the repo's map-review and check-decisions) and the onboard command each add
  their description to Claude's list of skills, so Claude can start them; a skill's full text loads only when it runs. Each of the three
  project agents adds its one-line description to Claude's list of agents.

## Known issues

- **Without Node,** session start says so once. After that, every prompt, every file read and every Grep shows a hook error, as does every
  Bash or PowerShell command that names `.project-map`.
  Install Node 20 or later, or disable the plugin.
- **A large index is cut.** Claude Code documents a 10,000-character limit for one hook's output. Once the
  session-start text would pass it (an index of about 7,800 characters, roughly 220 one-document directories), the
  index lists as many directories as fit, and says how many more there are. Onboarding warns. The forced decision
  then covers only the listed directories. On 2.1.311 the real limit sat higher, between about 12,400 and 16,300
  characters. Past it, Claude saw only a 2,000-character preview. Claude then searches past the cut: in a
  179-directory test repo it found the binding document in a left-out directory in 5 of 5 runs. Listing every
  directory without file names was tried, and found it in only 3 of 5.
- **A very large map file's labels are cut.** Past the same 10,000-character limit (about 150 or more labelled
  entries in one file), the read hook lists as many labels as fit. It then tells Claude to treat every later entry in
  that file as unreviewed and unverified. Splitting a long `captured.md` into several files keeps every label.
- **The forced decision** adds a step at the start of each session and after each compaction, even for a question.
- **The forced decision covers the first prompt you type in a session, or after a compaction.** A change you ask for
  in a later prompt gets none. Neither does work in a turn a background task started. In one real session (on an alpha of
  2.0.0), Claude made 45 file writes, and none came in reply to a first prompt that asked for that change:
  - 22 followed a first prompt that was a question: 1 in that turn, and 21 in the next prompt;
  - 6 came in the turn that carried on after a compaction while the session was idle;
  - 17 came in turns that background tasks started.
- **Claude often reads only some of the directories it marks yes.** In two real sessions (on an alpha of 2.0.0), each of three
  checked context windows marked 6 to 8 directories yes. Before changing code, Claude opened documents from 0 to 3 of
  them with the Read tool (3 to 4, counting reads through Bash and the rule files Claude Code loads on its own).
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
- **A committed entry's labels** ("unverified quote", "not found") come with a Bash command only when its output shows
  the entry, and can be missing when the output is reshaped: shown in part (a line cut short or wrapped, `grep -o`,
  colour codes), in an encoded form (`cat -A` or `cat -v` of non-ASCII text or tabs, `od`, JSON escapes), with its
  `>` markers stripped or its spaces changed, or only through a line that other entries of its file share.
- **Another repo's map entries printed through Bash get no label,** as a Read of them gets none. An entry there with
  the same line as one in this repo gets this repo's labels for it.
- **A document cited only inside parentheses is not re-found.** For example, in `Style guide
  (docs/style-guide.md), <date>` the entry is labelled "unverified quote", and its quote is not checked against the
  file.
  - The parentheses rule keeps a file a person merely mentioned from being taken as the source.
  - In scenario A1 (measured on 2.2.0), capture put the path first in 114 of 120 file-citing entries. The other 6, in one run,
    lost their check.
- **Decisions are named once per session.** A later report in the same session does not repeat them, so it is
  not a full list on its own. After a compaction, "named earlier" rests on what the summary kept.
- **Each read repeats its labels.** A Read carries the whole file's, and a Bash command those of the uncommitted
  entries and of the entries it printed. So until you commit the map, each such command lists its new entries.
  Committed entries whose only label is "unverified quote" share one line of entry ranges; in the owner's map
  that cut the labels by 82%. A line that a map file's only entry holds, such as its when line, labels that entry when another
  file's output shows the same line.
- **Before Claude Code 2.1.85,** which ignores the hook's `if` field, the Bash handler starts on every Bash command. It
  labels the map entries any command prints.
- **A turn nobody typed** is told apart by its first words, as Claude Code's transcripts record them: a background
  subagent's report or another session's message. If Claude Code passes such a turn in another form, it takes the
  forced decision, and your next prompt gets none. If the first turn after a compaction is a
  subagent's report and Claude goes on working from it, that work comes before the forced decision.
- **Rules in `.claude/rules/` reach Claude only through Claude Code.** Claude Code delivers a `paths:` rule
  when Claude reads, writes or edits a matching file. After a compaction, an edit made without a new read of the file
  gets no delivery: in the user's own sessions, 22 of 92 rule cases. The forced decision had not covered them either.
- **A repo whose only documents are in `.claude/rules/`** gets an empty index and no forced decision.
- **A `.claude/rules/` folder below the root** (`pkg/.claude/rules/`) stays in the index, since whether Claude Code
  loads one was not checked.
- **An automatic compaction in the middle of a turn** lets that turn keep writing before the next prompt brings the
  forced decision back.
- **On a resume,** Claude Code does not attach session-start text identical to what the resumed conversation already
  holds. Claude still has it, from the earlier delivery. A transcript then shows the hook's run without its context.
- **The closing line** about decisions followed appears even where nothing applies ("none").
- **Letter case** in map file names is folded as git's `core.ignorecase` says, ASCII letters only, as git does. It
  is read from the repo's own config file, where `git init` and `git clone` set it. A value set only in your global
  or system git config, in an included file or in `config.worktree` is not read. Only plain spellings are read: a
  bare `ignorecase`, `true`, `yes`, `on` or a whole number other than 0 count as true. Git's other spellings of true,
  such as `1k`, `0x1` or a value continued with `\`, count as false here, and a partly quoted value is skipped, so
  the line above it stands.
- **Agent memory loads before review**, as Claude Code's own does. The starter agents are told to keep only working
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

Not yet released. `/second-brain:tailor` no longer makes agents, skills or path rules: its survey of the repo,
`make <name>` and its drafts are gone. Ask Claude in your own words instead. What it makes is live from the next session, unless
you ask for a draft: the same file with `.draft` at the end, which Claude Code does not load and `/map-review` promotes. On ten
requests, one run each on Sonnet 5.5, the skills plain Claude made were right in 9, so tailor could not lead by the 2 its
bar asked, and did not run on them (V2-D37, item 4a). Drafts you have still wait for `/map-review`. A folder under
`.project-map/drafts/` is one tailor did not finish: keep it, or delete it.

## Uninstall

```
claude plugin uninstall second-brain@second-brain --scope project
claude plugin marketplace remove second-brain --scope project
```

- For a `--scope local` install, use `--scope local` in both commands.
- Your `.project-map/` files stay, and so does everything setup created (`CLAUDE.md`, the rule, the two skills, the
  agents). They are plain files: keep them, or delete them.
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
