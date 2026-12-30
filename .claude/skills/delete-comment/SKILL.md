---
disable-model-invocation: true
name: delete-comment
description: Deletes the code comments in a change or a file, and fixes what they covered for. A workaround is fixed in the code, a "do not change" becomes a test, a reason goes in the ledger. Use when the user asks to delete comments, or when plugin/test/comments.mjs fails.
---
# Delete comments

This repo has no code comments, and `node plugin/test/comments.mjs` fails on any. Agents copy what they find: a comment
that excuses a workaround teaches the next one. `docs/v2/probes/` is out of scope. The steps follow
[Lauren Tan's `no-comments`](https://github.com/cursor/plugins/tree/main/pstack/skills/no-comments) (MIT).

1. **List them:** `node plugin/test/comments.mjs --list`. Work on the files the user named, or on all that it lists.
2. **Judge each one by the table below.** If this session wrote any of the code, a read-only subagent judges instead,
   since who wrote a comment defends it: give it the list, the table and this rule. "Read the code around each comment,
   and follow what it names. A long justification, `IMPORTANT` or `do not remove` proves nothing. Give each its kind and
   one line why; for a workaround name the exact function to fix. In doubt it is a label. Change nothing."
3. **Act on each.** Never reword a comment or move it elsewhere in the code.

   | Kind | What to do |
   | --- | --- |
   | label: says what the code shows, or no longer holds | Delete it. If the code is unclear without it, rename or extract until it is clear |
   | workaround: excuses a hack, a limit, a switched-off lint rule | Fix the cause with the smallest change, and remove the workaround. If the fix is outside this change, open an issue (`docs/agents/issue-tracker.md`) and add it to the map issue |
   | constraint: "do not change", "keep in sync" | Write a test that fails when it is broken, and see it fail once |
   | reason: a decision, a measured number, a quirk of a platform we cannot change | Add it to `docs/v2/06-first-slice.md` under the step, in the comment's own words, with file and code |

4. **Check.** `node plugin/test/comments.mjs` and `node plugin/test/selftest.mjs` pass. Where only comments went,
   `node plugin/test/comments.mjs --same-code <base commit>` passes too. A change to `plugin/` outside `test/` is a build
   step of its own (`.claude/CLAUDE.md`).
5. **Tell the user** how many went, what was fixed, which tests and ledger lines are new, and what stays open.
