## Gates

This plugin's safety rests on gates: checks that decide what setup may write into a repo, and what a review of the map may make
live in `.claude/` (skills, agents, rules, hooks, settings). When a change adds, moves or relies on a gate,
or changes what can reach one, list every route around it, and raise an open route as important:

- Every part of the file, not only its front matter. A skill's `!` command lines run when it loads; an agent's
  `memory: project` turns on Read, Write and Edit whatever `tools` says.
- Every file that lands with it, such as the files beside a skill's draft.
- Every state of a file that setup writes to: uncommitted, untracked, edited, a link out of the repo, another encoding or line ending.
- Every kind that takes the same path: skill, agent, rule, and a change to an existing one.
- Every spelling of a name: Windows and macOS file systems ignore case, so two names that differ only in case
  are one file there.
