## Gates

This plugin's safety rests on gates: checks that decide what may become live in `.claude/` (skills, agents,
rules, hooks, settings), and hooks that label what Claude reads. When a change adds, moves or relies on a gate,
or changes what can reach one, list every route around it, and raise an open route as important:

- Every part of the file, not only its front matter. A skill's `!` command lines run when it loads; an agent's
  `memory: project` turns on Read, Write and Edit whatever `tools` says.
- Every file that lands with it, and every input a verdict depends on: scripts, case files, check scripts,
  files beside a draft.
- Every kind that takes the same path: skill, agent, rule, and a change to an existing one.
- Every event the content can arrive by: a Bash call that exits non-zero fires PostToolUseFailure, not PostToolUse.
- Every spelling of a name: Windows and macOS file systems ignore case, so two names that differ only in case
  are one file there.
