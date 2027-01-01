# Team Decisions (v2): working rules

This branch, `dev` (called `v2` up to 2026-12-25), holds v2 of the `team-decisions` plugin, called `second-brain` up to 2.12.0 (V2-D39). The product is `plugin/` (2.16.0, released 2027-01-01). v2 replaced v1 on `main` at
2.0.0; v1 is dropped; its last state is tag `v1-final`. Read v1 with `git show v1-final:<path>` when evidence is
needed; never copy v1 code or rules in.

Before a build step, read the files of `.project-map/` that it touches and the map issue
(`gh issue list --label wayfinder:map`); `docs/v2/00-charter.md` is the brief. Then follow `docs/v2/01-process.md`: one decision at a time, the check
written before it runs, and the step gate at the end of every step.

- Every rule that applies today is an entry in `.project-map/`, and nowhere else. `docs/v2/DECISIONS.md` keeps how each was
  decided (`V2-Dnn`: options, tests, history): open it only for the why, by id, never whole. This overrides the ADR path of
  `/domain-modeling`.
- A LOCKED decision is not re-argued. Cite its id. It reopens only when one of its triggers fired, or on the user's word. A
  decision that sets, changes or ends a rule changes its entry in the same commit.
- Research goes in `docs/v2/research/<date>-<topic>.md`, with sources. The repo is public: no secrets, session ids,
  absolute local paths, email addresses or transcript quotes.
- Probes go in `docs/v2/probes/<decision-id>-<name>/`. The probes up to 2.14.1 were removed from the branch: the ledger's
  `probes/` links resolve at tag `probes-archive` (up to 2.7.0), `probes-archive-2.13` or `probes-archive-2.14` (`git show probes-archive-2.14:docs/v2/probes/<path>`). A change to `plugin/` is a build step in
  `docs/v2/06-first-slice.md`: its checks are registered before it is built, and it runs from a copy until they pass.

## Check your work
- Test: `node plugin/test/selftest.mjs` (CI runs it on Linux, macOS and Windows)
- Lint: `claude plugin validate plugin` (the manifests)
- No code comments: `node plugin/test/comments.mjs` (CI runs it, and any comment fails; `.claude/skills/delete-comment/SKILL.md` says what to do instead)

## Team memory (this repo runs its own plugin)
`.project-map/` is the plugin's team memory here: `plugin.md`, `work.md`, `measuring.md`, `releases.md` and `guidelines.md` (what research found). To check a change
or a plan, hand it to the `decision-checker` agent, and name the step's registration in `docs/v2/06-first-slice.md`.

## Agent skills

### Issue tracker

GitHub Issues on `Cain-Ish/claude-code-plugin`, via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See
`docs/agents/triage-labels.md`.

### Domain docs

See `docs/agents/domain.md`.

This project's decisions are kept in `.project-map/`, one topic file per area. Before you change an area, read its
file. When someone states a decision or rule for this project, or a document from outside this repository sets one, add
it there, as `.project-map/README.md` shows, and mark an older one that it replaces.

Before you follow an entry that came from a document, check that the document still says it; if not, follow the document.

When you finish, name each recorded decision you followed and who or what it came from, except one that has ended. Once a
reply has named a decision, later replies in this session leave it out.

When a tool could enforce a rule you recorded, offer the user a check for it; do not add it unasked.
