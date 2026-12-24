This release removes parts that showed no gain when compared with doing without them, and has Claude offer you a check when you state a rule that a tool can enforce.

## New

- When you state a rule such as "nothing in `src/` calls `console.log`", Claude records it and offers a lint rule, a test or a hook. One line in `CLAUDE.md` now asks for this; it was a table in the map's README. In 10 sessions each on Sonnet 5.5, Claude offered a check in 10 with the line, 7 with the table, and 0 without the plugin.
- The map's README has a section on reviewing the map. Ask Claude to review the team memory, and it lists stale, duplicate and replaced entries and changes nothing before your answer.

## Removed

- `/second-brain:status`. Ask Claude to review the team memory instead.
- `/map-review`, which setup used to add to your repo. The README section takes its place: right on 10 of 10 made-up maps, against 8 with the skill.
- The `when:` line of an entry. Nothing read it.
- The starter file `.project-map/decisions.md`. With it, 9 of 10 decisions landed there instead of in a file for their own area. Yours stays.

## Fixed

- The session-start line about work waiting for review says to run setup first when your map's README has no review section.
- Setup's report says that the checker keeps notes only while auto memory is on.

## Upgrading

1. `claude plugin marketplace update second-brain`
2. `claude plugin update second-brain@second-brain`
3. Run `/second-brain:setup` again, review the diff and commit it.

The README's "From 2.9.0" says what you can delete, and what to change by hand if you edited setup's files.

## Known limits

- The comparisons ran on Sonnet 5.5, in small made-up repos.
- The plugin costs tokens: in the sessions above, a median of 93k against 63k for Claude Code without it.
- On a map of 412 entries, Claude followed the current rule in 10 of 10 tasks, at 140k tokens a task against 88k at 40 entries.
- Hook timing: on a 32-thread Windows machine, session start added 49 ms with one session and 117 ms with 8 at once, over our own bar of 100. 2.9.0 added 50 and 119 in the same run. Most of it is starting `git`.
- Fix commits in the last 30 days, by part: setup 6, session start and the removed hooks 5, the shared map code 5, templates 2, skills 2. None since 2.9.0.
