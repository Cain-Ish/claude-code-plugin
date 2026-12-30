---
name: work
description: How work is planned, decided, checked and recorded in this repo. Read it before starting a step, or recording a decision.
---
# Work

### where decisions are kept
> Every rule that applies today is an entry in `.project-map/`, and nowhere else. `docs/v2/DECISIONS.md` keeps how each was decided: options, tests, results and history. A decision that sets, changes or ends a rule changes its entry in the same commit.

- id: one-place
- source: the user, 2026-12-28
- verified: 2026-12-28 "Yes, one place", in answer to "Should I make the team decisions folder the one place for every rule that applies today?" (V2-D04 in docs/v2/DECISIONS.md)

### how a decision is made
> One decision at a time. The check and what passes are written down before it runs. After three failed attempts the question goes up a level. A settled decision is reopened only when one of its triggers fired, or by the user.

- id: decision-process
- source: the user (the full process is docs/v2/01-process.md), 2026-10-19
- verified: 2026-12-28 read in the ledger (V2-D01 in docs/v2/DECISIONS.md)

### how work is built and verified
> remember to use plugins and agents already exist plus do not overengineer - in verification check if code can be rewrie to be shorter and smarter than do it. think before implement code

- id: reuse-existing-no-overengineering
- source: the user (said in three sessions), 2026-11-23
- origin: dream 2026-11-25
- verified: 2026-11-25 accepted in review

### the implementation plan
> If you find issue, gaps, improvement do not leave it and add it to the implementation plan - remember that because we skip it and lose track of them

- id: findings-go-into-the-plan
- source: the user, 2026-11-25
- verified: 2026-11-25 stated by the user

### checking that planned work is finished
> make a full status check of all features, improvements and changes. compare them with the planned features to add. confirm if all is added … add changes if needed and ponytail audit at the end

- id: full-status-check-then-audit
- source: the user (said in two sessions), 2026-11-25
- origin: dream 2026-11-27
- verified: 2026-11-27 accepted in review

### commits while another session shares the working tree
> commit explicit paths only; … re-read the tail of 06 before you append to it; … run `git pull --rebase` before pushing

- id: shared-tree-commits
- source: the user, 2026-11-25
- origin: dream 2026-11-27
- verified: 2026-11-27 accepted in review

### long runs
> keep track of repeats and time - react to not lose time and tokens

- id: track-repeats-and-time
- source: the user, 2026-11-26
- origin: dream 2026-11-27
- verified: 2026-11-27 accepted in review

### cleaning up after a run
> remember to clean up when you finish it cause last time similar session left 8gb leftovers

- id: clean-up-leftovers
- source: the user, 2026-11-26
- origin: dream 2026-11-27
- verified: 2026-11-27 accepted in review

### other plugins in this repo
> `ecc` and `exa` stay off while working here, through `.claude/settings.local.json`.

- id: other-plugins-off
- source: the user, 2026-10-19
- verified: 2026-12-28 read in the ledger (V2-D06 in docs/v2/DECISIONS.md)

### building a change to the plugin
> A change to `plugin/` is a build step in `docs/v2/06-first-slice.md`: its checks are registered before it is built, and it runs from a copy until they pass.

- id: checks-before-build
- source: this repo's instructions (`.claude/CLAUDE.md`)
- verified: 2026-12-28 read there

### code comments
> Code outside `docs/v2/probes/` gets no comments. `node plugin/test/comments.mjs` counts the ones left, and its baseline only falls.

- id: no-code-comments
- source: the user, 2026-12-02
- status: replaced 2026-12-29 by no-comments-at-all
- verified: 2026-12-28 read in docs/v2/06-first-slice.md, section 12

### code comments, as a hard rule
> Code outside `docs/v2/probes/` has no comments, with no exception and no baseline: `node plugin/test/comments.mjs` fails on any. The code that a comment would excuse is fixed, a "do not change this" becomes a test, and a reason goes in `docs/v2/06-first-slice.md`.

- id: no-comments-at-all
- source: the user (after Lauren Tan's `no-comments`; that nothing may stay is ours, she keeps a short list), 2026-12-29
- verified: 2026-12-29 the check was run here and finds none (section 86 of docs/v2/06-first-slice.md)

### what a public repo may hold
> The repo is public: tracked files hold no secrets, session ids, absolute local paths, email addresses or transcript quotes.

- id: public-repo
- source: this repo's instructions (`.claude/CLAUDE.md`), since 2026-10-19
- verified: 2026-12-28 read there
