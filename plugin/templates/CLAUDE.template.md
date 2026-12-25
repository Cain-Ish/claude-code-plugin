# Project guide for Claude

Only what Claude cannot learn from the code belongs here; keep it short.

## Check your work
- Test:
- Lint:
- Build:

## Team memory
This project's decisions are kept in `.project-map/`, one topic file per area. Before you change an area, read its
file. When someone states a decision or rule for this project, or a document from outside this repository sets one, add
it there, as `.project-map/README.md` shows, and mark an older one that it replaces.

Before you follow an entry that came from a document, check that the document still says it; if not, follow the document.

When you finish, name each recorded decision you followed and who or what it came from, except one that has ended. Once a
reply has named a decision, later replies in this session leave it out.

When a tool could enforce a rule you recorded, offer the user a check for it; do not add it unasked.

When the user asks to check a change against the decisions, run the `check-decisions` skill; to check a plan, use the
`decision-checker` agent.
