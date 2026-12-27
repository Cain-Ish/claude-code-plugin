---
name: check-decisions
description: Checks the uncommitted change against this project's recorded decisions in .project-map/ and .claude/rules/. Use it whenever someone asks to check a change against the project's decisions, and before committing a change in an area that has recorded decisions.
context: fork
background: false
agent: decision-checker
---
Check this uncommitted change against the project's recorded decisions. $ARGUMENTS

New untracked files:
!`git ls-files --others --exclude-standard --full-name :/`

The diff:
!`git diff --no-ext-diff --no-color HEAD 2>/dev/null || git diff --no-ext-diff --no-color --cached`
