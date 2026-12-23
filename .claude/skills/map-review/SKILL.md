---
name: map-review
description: Reviews the team memory in .project-map/ with the user. It accepts or rejects a dream's proposals, promotes draft rules, skills and agents and changes to them, settles entries that are due or stale, and marks duplicates and replaced entries. Use when the user asks to tidy or check the team memory, or when proposals, drafts or due entries wait and the user agrees to review them.
---
# Review the team memory

Work through each list with the user, one item at a time. Done when every list is empty or the user stops. Run its
commands with the Bash tool, never PowerShell.

1. **Proposals.** Entries with a `- proposed: dream <date>` line (grep `.project-map/`). Show each one, with the
   dream's reason if this session has the dream's report. Wait for the user's answer before any edit.
   - Accept: replace the line with `- origin: dream <date>` and add `- verified: <today> accepted in review`.
   - Reject: delete the entry if it is not yet committed. If it is committed, replace its `proposed` line with
     `- status: expired <today> by review: rejected`.
   - A committed entry that a dream gave a `- status:` line is a proposal about that line only. Accept: replace the
     `proposed` line as above. Reject: delete the status line and the `proposed` line, and leave the entry as it was.
2. **Drafts.** Files named `.claude/rules/*.md.draft`, `.claude/skills/*/SKILL.md.draft` and
   `.claude/agents/*.md.draft`. Show each one, and wait for the user's answer before any edit. Show its whole text, not a
   summary.
   - A draft beside a file of the same name without `.draft` is a change to that file: show it as a diff against
     the file (`git diff --no-index <file> <file>.draft`).
   - Its powers, before the question: name each one it sets, new or not, and what it allows: `permissionMode`,
     `hooks`, `mcpServers`, a skill's `allowed-tools`, an agent's `memory` other than project or local, and any line
     that runs a command as the skill loads (an exclamation mark before a backtick or after a code fence). If it sets
     none, say so. If its front matter is not plain `key: value` lines, say that this can hide one. Name every
     other file and link in a skill draft's folder too, subfolders included: they ship with it.
   - Promote, on the user's yes: rename it without `.draft`, which replaces the file a change draft sits
     beside. Claude Code loads it from the next session.
   - Discard: delete it.
3. **Due and stale entries.** Read every topic file; use a script if that is quicker. An entry needs attention when:
   - its `- review:` date has passed;
   - its quote is no longer word for word in the file its source names, line breaks and parts left out with `...` aside;
   - that file was committed after the entry's `verified` date, if it has one;
   - its status line names a replacement the map does not hold;
   - it names a repo path that does not exist.

   An entry that a status line has ended counts only for the missing replacement. Show each one with its reason, ask
   whether it still holds, and wait for the user's answer before any edit.
   - It holds: set `- verified:` to today with how it was confirmed, and set a new `- review:` date or remove the line.
   - It changed: update the quote, the source or the status line to what holds now, and set `- verified:` to today.
   - It ended: add `- status: expired <today> by review: <what still holds>`.
4. **Duplicates and replaced entries.** Read every topic file. Look for entries that say the same as another, and entries
   that a later one replaced without a status line. Show each pair, and wait for the user's answer before any edit. On a
   yes, keep both entries and their quotes, and add to the duplicate, or to the replaced one, the line
   `- status: superseded <today> by <the other's id>: <what still holds>`.
5. Show `git diff --stat`. Tell the user that committing is the review: an entry counts as reviewed once it is
   committed. Offer to commit only the files this review changed, and `.project-map/dreams.md` when it holds a line
   not yet committed, so other work on the branch stays as it is:
   `git add <those files> && git commit -m "Review the team memory" -- <those files>`. Before it, show any change in
   those files that this review did not make (`git diff HEAD -- <those files>`), and commit a file that holds one
   only on the user's yes.
