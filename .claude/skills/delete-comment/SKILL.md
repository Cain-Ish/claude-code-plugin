---
disable-model-invocation: true
name: delete-comment
description: Deletes code comments under the no-comments ratchet. Each comment is sorted as tautology, stale, excuse or decision record; excuses become issues and decisions move into the ledger before the comment goes. Use when the user asks to delete comments, lower the comment baseline, or run the comment pass again.
---
# Delete comments

This codebase has no code comments. `plugin/test/comments.mjs` is the lint, and CI runs it. It fails when a file has
more comment lines than `plugin/test/comments-baseline.json` allows, or fewer (then lock the drop in). `docs/v2/probes/`
is out of scope: probes are frozen records of their checks (those up to 2.7.0 are at tag `probes-archive`). The why of the code lives in `docs/v2/DECISIONS.md`
(decisions) and `docs/v2/06-first-slice.md` (build steps), never in ADR files (`.claude/CLAUDE.md`).

1. **Branch off `v2`**, never `main` (main holds only released products, and a release copies `plugin/` from v2).
   Done when `git merge-base --is-ancestor origin/v2 HEAD` succeeds.
2. **Pick whole files.** `node plugin/test/comments.mjs --estimate` gives the totals, and `--list` gives each comment.
   A pass takes whole files, so each file it touches ends with zero comments. Files under `plugin/` outside `test/`
   are the product: the self-test pins their hash, so they go in their own commit, as a build step registered in 06
   before the edit (see section 12 of 06 for the shape). Done when the file list is written down.
3. **Sort each comment.** Group adjacent comment lines into blocks, write them to batch files of about 90 blocks in
   an untracked folder, and give each batch to a subagent with [categorise.md](categorise.md). Check a sample of each
   batch by hand before acting on it. Done when every block has one category.
4. **Act on each block.**
   - tautology, stale: delete it.
   - excuse: open a GitHub issue (`docs/agents/issue-tracker.md`) with the limit, the fix and the file, then delete
     the comment. Add the issue to the map issue (label `wayfinder:map`) as a next step: found work goes into the
     plan (`.project-map/decisions.md`, findings-go-into-the-plan).
   - decision: grep the ledger phrase the categoriser gave. If the ledger or 06 holds that fact, delete the comment.
     If not, add the fact first, as a dated note under the 06 step it came from (a LOCKED record in `DECISIONS.md`
     takes only decision events), then delete the comment.
   Done when the files picked in step 2 have no comment left.
5. **Check.** `node plugin/test/comments.mjs --same-code <base commit>` must say only comments and blank lines
   changed. `node plugin/test/comments.mjs --update` locks the drop into the baseline, and then
   `node plugin/test/comments.mjs` and `node plugin/test/selftest.mjs` must pass. For a product commit, move the hash
   in `selftest.mjs` and record the new product hash in 06. Done when all of these pass.
6. **Commit with the step gate** (`docs/v2/01-process.md`, rule 9: Produced, Doubted, Next needs), then open the PR to
   `v2`. Done when the PR is open and CI is green.
