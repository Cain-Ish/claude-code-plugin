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
