# v2 architecture

**Status:** describes 2.16.0 (06, sections 82 to 96). Why each removed part went: D37 in [DECISIONS.md](DECISIONS.md), and the sections of 06 it names. Earlier versions of this page are in git
history. One page by design (charter, definition of done item 3).

## What runs

A Claude Code plugin with 1 hook event and 1 skill. It has no command, agent or MCP server of its own, and makes no model call in a hook
(V2-D18). Most of the work is done by plain files that setup puts into the repo, in Anthropic's layout (V2-D29):

1. **`CLAUDE.md` sends Claude to the team's decisions** in `.project-map/` before it changes an area, and holds four short texts: record a
   decision when someone states one, check that an entry's document still says it, name the decisions followed, and offer a check for a rule that a
   tool can enforce (V2-D14, D16, D23, D37 item 13). The entry's format is in the map's README alone.
2. **Claude writes each decision as an entry** in a topic file, with its source, date and status (V2-D13, D30). A replaced entry stays, with a
   status line that names the new one (V2-D28). A commit is the review; nothing marks an uncommitted entry (06, section 38).
3. **`/check-decisions`, when the person asks, hands the uncommitted diff to the `decision-checker` agent,** which reports what follows and what breaks a decision
   (V2-D20, D37).
4. **Asked to review the team memory,** Claude follows a section of the map's README and changes nothing before the person's answer.

Session start sends each decision in force as one line where they are few (06, section 84), else their names by file, so that Claude looks up the one that fits (section 90), else the topic files (section 82); it lists none of the repo's documents (V2-D21, D22). Beside them stands one sentence that asks Claude to record a decision told in passing (section 95). In a session that moved into a git worktree it reads that worktree's files (section 87). The files work with the
plugin off, for a teammate who does not have it (PM4).

## Files

| Path | What | Who writes it | Decision |
| --- | --- | --- | --- |
| `CLAUDE.md` or `.claude/CLAUDE.md` | the section "Team memory", with the four texts | setup creates it, or appends to one that git shows committed and unchanged, or replaces an earlier version's texts there; otherwise it shows the person the lines | D14, D16, D23, D29 |
| `.claude/skills/check-decisions/`, `.claude/agents/decision-checker.md` | the check, and the agent that runs it | setup | D20, D29, D37 |
| `.claude/agent-memory/decision-checker/` | the breaks that recur (`memory: project`; needs auto memory on) | the agent | D20 |
| `.project-map/README.md` | the format, how to review | setup | D11, D29 |
| `.project-map/*.md` | topic files: `name` and `description`, then entries: a heading, the quote, `id`, `source` ending in a date, `verified`, and optionally `review` and `status` | Claude, as decisions are stated; people | D13, D14, D28, D30 |

**Left by earlier versions, and still handled:** entries with `- proposed: dream <date>` and files ending in `.draft` under `.claude/` wait for a
review; an entry's `when:` line is kept, unless a long file is split. `.project-map/dreams.md`, `evals/` and `drafts/` have no use any more. Per machine, a 2.7 dream that stopped
leaves `dream.lock` or `undone.txt` in the plugin's data folder; nothing reads them now (06, section 65).

**Setup never commits.** It creates a file only when it is missing. It replaces one only when its text is an earlier version's template (listed by
hash in `setup.mjs`) and git shows it committed and unchanged. In `CLAUDE.md` it finds an earlier version's texts by length and hash, and replaces them only when no edited remainder shows (an old opening or a later phrase of it) and the file's line endings are all alike; else it leaves them, and at most appends a text that is missing. Where it finds none of those, it puts this version's naming line in the place of 2.12.0's, matched whole. `.claude/rules/project-map.md`, from 2.10.1 and before, stays, and the report says that it can go. It refuses a home folder, and any target that a link carries out of the repo. Its
report names the branch, the work that was already uncommitted, and the diff of each file the repo has changed. That is the script. Then Claude, by the skill's text, fills or deletes
the template's empty "Check your work" lines in `CLAUDE.md`, whether or not the file is committed, and offers a test command where a `CLAUDE.md` names none (06, section 75).

## The hook

`SessionStart`, Node 20 or later started without a shell (`args`, Claude Code 2.1.139 or later); it says so when Node is older, and Claude Code reports an error when Node is missing (06, section 96). It takes the git toplevel as the repo's root.

| What it sends | To whom | When |
| --- | --- | --- |
| each of the four texts that neither `CLAUDE.md` nor `.claude/CLAUDE.md` holds, an earlier version's counting as held; with the entry format from the README's template when the capture text is missing and the repo has no `.project-map/README.md`: up to 2 KB, and nothing once they hold all four | Claude | every start |
| each decision in force as one line, by who made it, with its heading, the remark on its source, its status, review date or `proposed`; within 4,500 characters with the texts above, which is about 10% of a bare request (06, sections 84 and 90) | Claude | every start where all of them fit and every topic file holds entries only |
| otherwise the names of the decisions in force by file, a heading up to its first `: `; a file with other text stands there with its description and a remark that its decisions are not named; Claude is asked to tell the user once who made one that it looked up (section 97, after 2.16.0); within 9,500 characters with the texts above, since Claude Code shows a hook's text whole up to 10,000 (06, section 90) | Claude | every start where the names fit |
| otherwise the topic files that hold a decision, with their descriptions, a file over 16,000 characters marked to be searched; or that there is none; within 2 KB with the texts above, and not beside the entry format, as names can be (06, section 82) | Claude | every start in a repo that has `.project-map/` |
| what waits for review (proposals, drafts) | the person | `startup` and `clear` |
| that git is missing | the person | every start |

It starts no other program: git is looked for on `PATH`, not run (06, section 53). Not used: `PreToolUse` (D18), `SubagentStart` (D12), `UserPromptSubmit` (D22), MCP.

## Budgets (PM8)

- **Always on, per session:** 0.9 KB in `CLAUDE.md`, the whole section, and the decisions in force, up to 4,500 characters, or their names, up to 9,500, or the list of files, up to 2 KB.
- **Against plain Claude, in tokens** (06, sections 82 and 84; Sonnet 5.5, Opus 5.5): 5% more and 2% fewer in a repo with no decision; 18% more on both on a task that one of 134 decisions covers, which plain Claude followed in 0 of 10;
  19% and 9% more on a one-step task in such a repo. With the list of files, where the decisions do not fit, in the same batch: 18% and 4% more, and 78% and 18% more. 2.13.6 cost 17% and 9% more, then 40% and 56%.
  With names, in a repo with 122 decisions that do not fit as lines (section 90): 1% more and 8% fewer on a one-step task by the mean, 10% and 7% more by the median, where 2.14.1 took 105% and 11% more by the mean. A bare request takes 9.6% and 9.5% more, and 9.3% where the lines just fit; from some 130 names on it is over 10%, by the same rate; at the most, 184 names in 9,491 characters, it takes 3,200 tokens more, 12 to 13% in section 95's repos (with section 97's sentence 52 characters fewer fit).
- **Time:** at most 100 ms of added p95 at 1 session on every CI machine, and at 8 concurrent on the reference machine in its reference state (a
  CPU sample of at most 10% before each run, empty Node at most 100 ms p95) (V2-D18). Measured for 2.12.0: 19 ms at 1 session and 32 at 8; with section 82's list and twelve topic files, on a machine not quite quiet: 38 and up to 89; with section 84's build, in the reference state: 42 to 48 at 1 session and 65 to 66 at 8; 2.14.1, in the same state: 22 to 24 and 35 to 42; 2.15.0: 26 to 37 and 45 to 53 (section 93); 2.16.0: 17 to 22 and 30 to 37 (section 95).
- **Code:** 559 product lines.

## Known weaknesses, each with its trigger

- **A rule that only a repo document holds** is often missed: followed in 3 of 20 with nothing listed, against 12 of 20 with the index and the
  question (06, section 30). The user removed both, knowing this. A rule in the map was followed in 20 of 20.
- **An uncommitted entry carries no mark** (06, sections 37 and 38). An entry from a pasted page was followed in 4 of 10 tasks, and Claude said
  that it was not committed in 9. The user
  removed the label knowing this. A page that names a team member: recorded with the page as its source, and the person told, in 10 of 10, then followed in 10 of 10
  (section 59). Unmeasured: Opus, a repo outside git, a page written to deceive.
- **Capture may copy repo rules,** or the task itself, into the map. D14's accepted risk; since 2.13.3 the map's README says not to, and 0 of 20 ordinary sessions did, against 7 of 20 before (06, sections 71 and 72).
- **A changed source.** Nothing says that an entry's source no longer holds its quote; a `CLAUDE.md` line asks Claude to check, and a review of
  the map looks for it (06, sections 29 and 44). A D16 trigger if field sessions follow old entries.
- **A replaced entry.** An output that cuts off its status line shows the entry as if it held (D28). On a map of 412 entries that came up in 1 of 10
  sessions, and misled none (06, section 48).
- **Stale documents.** A document that contradicts a binding rule is not flagged.
- **Two texts disagree:** `CLAUDE.md` says to read an area's file before a change, session start's lines say to look nothing up there, and its names say to search it. In section 84 Claude mostly followed the lines.
- **A name that does not say what its decision is about.** Over 4,500 characters of lines Claude sees names only. One that shared no word with the request was followed in 12 and 14 of 20 (06, section 90). Two headings that start alike before a `: ` become one name.
- **An entry that is not committed yet** is sent with the others at every session start (06, section 84).
- **`CLAUDE.md` as a link out of the repo, or over 4 MB:** the plugin does not read it, so session start and setup repeat the texts (06, section 47).
- **`/check-decisions`** reads the staged diff and the untracked files' names before a first commit (06, section 57). Started below the repo's top folder, it needs the person's yes to read the decisions. Claude waits for its answer, in the terminal too (`background: false`; 06, section 77). It has no cap on a huge diff; it found a break at the end of 237 kB.
- **The `decision-checker` can write anywhere:** `memory: project` gives it Write and Edit with no path scope, so its limit to its own folder is
  an instruction, not a guard. Whether it catches a missed pattern rule on Opus (P1 R2) is not measured.
- **Naming a decision only once a session** holds in 4 of 5 on Sonnet 5.5 and 5 of 5 on Opus 5.5, in sessions of two turns (06, section 65; D23). Where names are sent, with section 97's sentence: the second reply names it again in 3 of 20 and 2 of 10, mostly where it applies again, and in 1 of 20 and 0 of 10 after a request that touches none.
- **An edited copy of an earlier version's texts in `CLAUDE.md`** stays long: setup names it, and `CHANGELOG.md` says how to move.
- **Template text reaches a repo set up earlier only where the repo left it untouched;** otherwise the setup skill offers the new lines.
- **Small machines with many sessions.** On a 4-core runner at 8 concurrent, session start added 143 ms p95 and more in 2.0.0's alpha builds.

## Not v2

Everything in the charter's non-goals. Also: no per-language code parser (V2-D21), no conversion of documents (V2-D15), no selector, and no
rule text pushed for a document's rules (V2-D22); no copy of a transcript (D10); nothing that makes or tests agents and skills (V2-D34).
