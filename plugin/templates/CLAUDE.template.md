# Project guide for Claude

Only what Claude cannot learn from the code belongs here; keep it short.

## Check your work
- Test:
- Lint:
- Build:

## Team memory
This project's decisions live in `.project-map/`, one topic file per area. Before you change an area, read its
topic file. When someone states a new decision, record it there, in the format `.project-map/README.md` gives.
To check a change against these decisions, run the `check-decisions` skill; hand a plan to the `decision-checker`
agent. Do so even after you have read the map yourself: the checker also reads `.claude/rules/`, and it keeps notes
on what earlier checks missed. For where-is and how-do-we questions about the code, use the `codebase-guide` agent.

This project keeps a map of its knowledge in the folder .project-map/. When, during your work, someone states a
decision or rule for this project, or you receive or read a document from outside this repository that states
requirements, specifications or rules the project's work must follow, add each one as its own entry, in the words
used, with its source, to the topic file in .project-map/ that covers its area. If none fits, create one named for
the area, such as avatars.md, that starts with this front matter:

---
name: <the area>
description: <what it covers, and when to read it>
---

Keep what will still matter in later sessions; leave out one-off details of the current task.
Decisions and rules for this project belong in this map, not in your auto memory, which is for your own way of working.
Entry format:

### <the part of the project it governs>
> <the decision, rule or requirement, in the words used>

- id: <a short unique slug, such as avatars-local-only>
- source: <who stated it, or the document's title or path>, <date>
- when: ["<kind of work it applies to>", "..."]
- verified: <YYYY-MM-DD> <how you know it holds, such as "stated by the PM">

End the source line with the date, as YYYY-MM-DD; put any other detail in parentheses before it.
If a decision holds only until a known date, add the line: - review: <YYYY-MM-DD>
When a new entry replaces, narrows or ends an existing one, keep the old entry and add this line under its when line:
- status: <superseded|narrowed|expired|done> <YYYY-MM-DD> by <the new entry's id>: <what still holds>

Never write session ids, email addresses or absolute file paths into an entry. The map is plain files in this
repository: your changes to it stay in the working tree and are reviewed with the commit, like any other change.

Before you follow an entry of `.project-map/`, check that its source still says it; if not, follow the source.

When you finish, name each of this project's recorded decisions you followed and its source, as the map entry or document gives it, unless you named it earlier in this session. Do not name a decision you did not follow, one whose status line says it no longer holds, or a source the record does not give.
