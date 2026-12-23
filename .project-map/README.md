# Team memory

This folder is the project's memory, for Claude and for people. It holds the decisions, rules and requirements that
the code does not show. It is plain Markdown, reviewed like code: an entry counts as reviewed once it is committed.

- **One topic file per area,** such as `avatars.md` or `components.md`. Each starts with front matter: `name`, and a
  `description` of what it covers and when to read it. `decisions.md` holds what fits no other area.

## Where it belongs

Not all that Claude learns is an entry. Before adding one, find its home here. Claude only offers the other homes;
the user decides, since a new rule or skill loads at once.

| What it is | Where it goes |
| --- | --- |
| A decision, rule or requirement for this project | an entry here |
| A procedure repeated across sessions | an entry here; offer the user a skill in `.claude/skills/` |
| A rule for certain paths that keeps being corrected | an entry here; offer the user a path rule in `.claude/rules/` |
| A task that needs its own context, tools or notes | an entry here; offer the user an agent in `.claude/agents/` |
| A rule a tool can enforce: a format, an import, a forbidden call | an entry here; offer the user a check (a lint rule, a test or a hook), since an instruction lowers the odds of a mistake and a check prevents it |
| A command every session needs and cannot find, such as how to run the tests | a line in `CLAUDE.md` |
| Where code lives, or what the code already shows | nowhere in the map: it changes, and Claude finds it |

## The plugin's skill

Claude starts `/second-brain:setup` when it fits. It asks your permission the first time. To allow it in advance, add
`Skill(second-brain:setup)` to `permissions.allow` in `.claude/settings.json`.

## An entry

```
  ### <the part of the project it governs>
  > <the decision, rule or requirement, in the words used>

  - id: <a short unique slug>
  - source: <who stated it, or the document>, <YYYY-MM-DD>
  - when: ["<kind of work it applies to>"]
  - verified: <YYYY-MM-DD> <how you know it holds>
```

## Its life

- **Captured in a session:** it shows in the working-tree diff until someone commits it.
- **Proposed by a dream:** it carries `- proposed: dream <date>` until a review accepts it, which turns that line
  into `- origin: dream <date>`.
- **Time-bound:** it carries `- review: <date>`. Once the date passes, a review asks whether it still holds.
- **Replaced, narrowed, expired or done:** it keeps its place, with
  `- status: <kind> <date> by <the new entry's id>: <what still holds>`.
- **Its history** is git's: `git log -p -- .project-map/`.

## Reviewing the map

When asked to tidy, check or review the map, read this first, then every topic file. List each entry that needs
attention, with its reason:

- its `- review:` date has passed; its quote is no longer word for word in the file its source names, line breaks and
  parts left out with `...` aside; that file was committed after its `verified` date, if it has one; its status line names a
  replacement the map does not hold; or it names a repo path that does not exist;
- it says the same as another entry, or a later entry replaced it and it has no status line.

An entry that a status line has ended counts only for a missing replacement. Change nothing before the user's answer.
Then: it holds, set `verified` to today, and give it a new
`- review:` date or remove that line; it changed, update the quote or the source too; it ended, keep it and add its
status line; it is a duplicate or replaced, keep it and add
`- status: superseded <today> by <the other's id>: <what still holds>`. Committing is the review: offer to commit only
the files you changed.

An entry with a `- proposed:` line waits for the user's yes too: accepted, that line becomes `- origin: dream <date>`
and `- verified: <today> accepted in review`; rejected, delete the entry, or, if it is committed, add
`- status: expired <today> by review: rejected`.

Look for files under `.claude/` whose names end in `.draft` too, and list them: each waits for the user's yes. Show it
whole, and name what it allows (`permissionMode`, `hooks`, `mcpServers`, `tools`, `allowed-tools`, `memory`, a command it
runs), the other files in a skill's folder, and a file of the same name that it would replace. On a yes rename it without
`.draft`; on a no delete it.
