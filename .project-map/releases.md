---
name: releases
description: Branches, versions and release steps. Read it before branching, merging or releasing.
---
# Releases

### releases
> From now on a release copies the product onto `main` (`probes/V2-8n-main/product.mjs`) and never merges `main` into `v2`.

- id: release-copies-product-to-main
- source: docs/v2/DECISIONS.md (V2-D03, re-locked on 8n), 2026-11-26
- verified: 2026-12-09 read in the ledger; the tool now runs from plugin/test/product.mjs with plugin/test/check1.mjs (06, section 12)
- status: narrowed 2026-12-25 by branch-v2-is-dev: holds, with the branch now called `dev`

### the development branch's name
> Rename v2 to dev

- id: branch-v2-is-dev
- source: the user, 2026-12-25
- verified: 2026-12-25 the branch is renamed on GitHub; `main` still holds only the product (V2-D03)

### which branch a change to plugin/ starts from
> each release copies plugin/ from v2 to main, so edits made only on main would be overwritten = New branch off v2 (Recommended)

- id: plugin-edits-branch-off-v2
- source: the user, chosen from Claude's options, 2026-12-02
- origin: dream 2026-12-08
- status: narrowed 2026-12-25 by branch-v2-is-dev: holds, with the branch now called `dev`
- verified: 2026-12-09 accepted in review

### releases
> Merging `v2` into `main` deletes the branch `v2` on GitHub, because the repo deletes a pull request's head branch on merge. Push `v2` back from the local copy right after the merge.

- id: v2-branch-deleted-on-merge
- source: found while merging PR #117, 2026-11-23
- status: narrowed 2026-12-09 by release-copies-product-to-main: holds whenever `v2` is merged into `main` by a pull request, which a release no longer does; the branch is called `dev` since 2026-12-25 (branch-v2-is-dev)
- verified: 2026-11-23 seen: the branch was deleted and PR #118 was retargeted to main

### releasing without asking
> continue till end and don't ask me each release. I sow the plan so finish it

- id: release-without-asking
- source: the user, 2027-01-01
- verified: 2027-01-01 stated by the user. Claude reads it so: until the plan (issue #115) is finished, a release whose checks pass goes out without a question, and its cost is told afterwards. Two kinds still wait for the user: one that costs more than they have accepted so far (about 12.5% on a one-word request with some 180 decisions, up to 14% for the spread between runs), and one in which decisions are followed in fewer than 9 of 10. The step that closes the plan ends this entry

### version 1
> v1 is dropped and gets no fixes. Its last state is tag `v1-final`: read it for evidence, never copy its code or rules.

- id: v1-dropped
- source: the user, 2026-12-25
- verified: 2026-12-28 read in V2-D02 (docs/v2/DECISIONS.md) and .claude/CLAUDE.md

### version numbers
> Versions follow 2.x. Each release gets a tag `vX.Y.Z` on `main`'s merge commit, so the tag holds only the product. A number whose tag exists already is skipped, and old tags stay.

- id: version-numbers
- source: Claude's default of 2026-10-19; the skip on the user's "Release" to 2.12.0, 2026-12-24
- verified: 2026-12-28 read in the ledger (V2-D05, V2-D03 in docs/v2/DECISIONS.md)
