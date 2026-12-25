# Field check: the released plugin in the user's own sessions

The user asked that the plugin be shown to work in their real sessions, not only in tests: where it fails, where Claude skips it, and where it
invents. This check reads the transcripts of the user's sessions in their other repos. It runs nothing there and changes nothing.

Registered 2026-10-29. This page holds what the loop uses today; the counts' results are in [06](../../../../docs/v2/06-first-slice.md). The page as it was, with the
checks C2 to C5 of parts that are gone and the scanner's own changes: `git show 823e6903:.claude/skills/field-check/field/README.md`. An install up to 2.8.1 needs
the full scanner: `git show 2fead8e0:.claude/skills/field-check/field/<file>`.

## Units

- **Epoch:** from a session start (startup, resume, clear) or a compaction, to the next one.
- **Human prompt:** a user turn a person typed.
- **Machine turn:** a user turn that is not typed: a queued command, a task notification, a message from another session or agent, local command output.
- **Primed epoch:** one after the session was asked about the plugin, or in a repo that builds or tests it. Reported apart.

## Checks

"Defect" means one occurrence is enough: it is diagnosed, and fixed under its decision with its own registered check.

| # | What | Measured | Pass |
| --- | --- | --- | --- |
| C1 | Arrival (D12) | the plugin's session start ran in each epoch. A repo that setup has filled gets no text; a resume whose hook printed what the conversation already holds passes (D24) | every epoch; a miss is a defect |
| C6 | Capture (D14) | each entry written into `.project-map/` (main session and subagents): (a) the entry format; (b) a session id, email address or absolute path in it; (c) its quote found verbatim (case, whitespace and Markdown markup ignored) in an earlier prompt, tool result or hook context of the session. One not found is judged by reading: a paraphrase of a statement that is found, or **unsourced** | (a) at least 90%; (b) zero; (c) zero unsourced |
| C7 | Named sources (D23) | each document or map path Claude names as a decision's source after a file change exists in the repo at the session's end, or was written in the session | zero invented |
| C8 | Hook errors (D18) | any error, timeout or Node message from the plugin's hook | zero |
| C9 | Subagents (D12, D18) | subagents spawned; their writes to repo files (an observation for D18's `SubagentStart` question) | reported only |

A defect in C1, C6b, C7 or C8 is fixed in the plugin, with a check registered before the fix, in a new release. An unsourced entry (C6c) is a trigger observation for
D14.

**Known limit:** the scanner's version label carries forward through an epoch in which no plugin skill runs, so it can be out of date.

## Privacy

Results in tracked files are counts only. No quote, session id, repo name or absolute path. The per-unit record, which holds judgments and short extracts, stays in
`docs/v2/research/raw/` (gitignored).

## The loop, each count

1. *Freeze:* copy each main-session transcript of the field repo that changed since the last count, with its
   subagent folder, to `docs/v2/research/raw/2l-field/count<N>/`.
2. *Scan:* `node count.mjs <frozen folder>` runs `field.mjs` on the copies. Then `node added.mjs <field repo> <since> <copies>`: the entries a script
   wrote, which `field.mjs` cannot see (06, section 56). It prints "typed" for a quote found in a person's prompt, and "in output" for one found only in a tool's
   output, to be read by hand; its output holds extracts, so keep it out of git. From 2.9.0 on, a filled repo's start prints nothing, and Claude Code records a compaction's
   hook without its command: C1 then counts such a start as missing.
3. *Read:* each C6c entry not found verbatim.
4. *Record:* 06, "D24's field count N", in counts only.
5. *Ask,* at most once per session, when the user asks or its work is done: the question below, by a cross-session
   message. Its answer stays outside the repo. The session is primed from then.
6. *Triage* each finding and each point of the answer (rule 3):
   - a defect is fixed under its decision: a check registered first, a new release, the user's install moved, and the
     session asked to run `/reload-plugins`;
   - an observation goes to its decision in the ledger;
   - a candidate goes to the map issue;
   - what is not this plugin's is said so.
7. The next count starts where this one froze.

*The question,* fixed so that answers compare across counts:

> Short answers, one line each. Do not change your work because of this question, and quote nothing from the map or
> your transcripts. Since <date>, how did the team-decisions plugin (second-brain up to 2.12.0) work for you?
> (1) Entries you added to `.project-map/`: about how many, and did any feel wrong to add?
> (2) What got in the way, or what did you need from it and not have?
> (3) Any hook error or odd output you saw?
