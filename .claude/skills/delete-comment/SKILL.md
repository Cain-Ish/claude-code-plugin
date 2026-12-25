---
disable-model-invocation: true
name: delete-comment
description: Deletes code comments under the no-comments ratchet. Each comment is sorted as tautology, stale, excuse or decision record; excuses become issues and decisions move into the ledger before the comment goes. Use when the user asks to delete comments, lower the comment baseline, or run the comment pass again.
---
# Delete comments

This codebase has no code comments. `plugin/test/comments.mjs` is the lint, and CI runs it. It fails when a file has
more comment lines than `plugin/test/comments-baseline.json` allows, or fewer (then lock the drop in). `docs/v2/probes/`
is out of scope: probes are frozen records of their checks (those up to 2.13 are at the tags `probes-archive` and `probes-archive-2.13`). The why of the code lives in `docs/v2/DECISIONS.md`
(decisions) and `docs/v2/06-first-slice.md` (build steps), never in ADR files (`.claude/CLAUDE.md`).

1. **Branch off `dev`**, never `main` (main holds only released products, and a release copies `plugin/` from dev).
   Done when `git merge-base --is-ancestor origin/dev HEAD` succeeds.
2. **Pick whole files.** `node plugin/test/comments.mjs --estimate` gives the totals, and `--list` gives each comment.
   A pass takes whole files, so each file it touches ends with zero comments. Files under `plugin/` outside `test/`
   are the product: the self-test pins their hash, so they go in their own commit, as a build step registered in 06
   before the edit (see section 12 of 06 for the shape). Done when the file list is written down.
3. **Sort each comment.** Group adjacent comment lines into blocks, write them to batch files of about 90 blocks in
   an untracked folder, and give each batch to a subagent with [categorise.md](categorise.md). Subagents call too
   much "tautology": read every tautology in the files picked by hand, and keep as one only a pure label or a
   restatement of the code; a block with a reason is a decision. Done when every block has one category.
4. **Act on each block.**
   - tautology, stale: delete it.
   - excuse: open a GitHub issue (`docs/agents/issue-tracker.md`) with the limit, the fix and the file, then delete
     the comment. Add the issue to the map issue (label `wayfinder:map`) as a next step: found work goes into the
     plan (`.project-map/decisions.md`, findings-go-into-the-plan).
   - decision: move it whole into 06, in the comment's own words, under the pass's step, with the file and the
     code it sat on, then delete the comment. A ledger phrase that greps is not enough: 5 of 20 such records
     held only part of the comment (06, section 12). A LOCKED record in `DECISIONS.md` takes only decision events.
   Done when the files picked in step 2 have no comment left.
5. **Check.** `node plugin/test/comments.mjs --same-code <base commit>` must say only comments and blank lines
   changed. `node plugin/test/comments.mjs --update` locks the drop into the baseline (it never adds a file: a file
   moved in with its comments gets its baseline entry by hand, at its count), and then
   `node plugin/test/comments.mjs` and `node plugin/test/selftest.mjs` must pass. For a product commit, move the hash
   in `selftest.mjs` and record the new product hash in 06. Done when all of these pass.
6. **Commit with the step gate** (`docs/v2/01-process.md`, rule 9: Produced, Doubted, Next needs), then open the PR to
   `dev`. Done when the PR is open and CI is green.
