---
name: check-decisions
description: Checks the uncommitted change against this project's recorded decisions in .project-map/ and .claude/rules/. Use it whenever someone asks to check a change against the project's decisions, and before committing a change in an area that has recorded decisions.
context: fork
agent: decision-checker
allowed-tools: Bash(git diff *), Bash(git ls-files *)
---
Check this uncommitted change against the project's recorded decisions. $ARGUMENTS

New untracked files:
!`git ls-files --others --exclude-standard`

The diff:
!`git diff HEAD`
