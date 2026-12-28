---
name: setup
description: Sets up this repo for Claude in Anthropic's recommended layout, with CLAUDE.md, a skill that checks a change against the decisions, the project agent that skill runs, and the team memory folder. It creates what is missing, adds its section to an existing CLAUDE.md or .claude/CLAUDE.md that is committed and unchanged, replaces an earlier version's section there, and updates a file that is an earlier version's template, committed and unchanged. Use, after asking the person, when the layout is missing, and whenever someone asks to set it up or refresh it, also when it looks complete, since only this skill can tell whether its files are an earlier release's.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" setup:*)
---
!`node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" setup`

The report above lists what setup created, what it kept as it was, what it added to files that existed, what it
updated to this version's templates, and what it leaves to the user.

1. If `CLAUDE.md` has empty "Check your work" lines, from this setup or an earlier one, fill them with this repo's real
   commands. Find them in its build files (package.json scripts, a Makefile, pyproject.toml, a .csproj and the like).
   Delete each line you cannot fill. If a `CLAUDE.md` that was there names no test command and the repo has one, show the
   user the line and offer to add it.
2. If it added to files that existed, or replaced an earlier version's texts, show the user the new lines. Do not add them
   again.
3. For each "For you" item, show the user the exact text and where it goes. Add it with an edit once they agree; an
   item that names a file to delete is theirs to delete.
4. For each file that differs from this version's templates, the report shows its diff against the template: lines
   marked `+` are the template's, lines marked `-` are the file's own. Show the user the `+` lines, and add them with
   an edit once they agree, keeping the file's own lines.
5. For a long decisions file, show the user the areas you would split it into, and say that the old file is deleted and
   its `- when:` lines are left out. Once they agree, and it is committed, make one topic file per area as `.project-map/README.md` shows, each with a description that names what it covers. Move
   the entries with a script, never by retyping: each goes to one file, word for word, without its `- when:` line, which
   nothing reads. Check with a script that no entry is missing, doubled or changed, and only then delete the old file.
6. Tell the user, in at most eight lines: what was created, added or updated, what it could not update and why, any
   warning, the branch it was written
   on and any uncommitted changes that were already there, each file that differs from this version's templates, and
   whether anything was written. They review the diff, then commit it.
