# Team Decisions (v2): working rules

This branch, `dev` (called `v2` up to 2026-12-25), holds v2 of the `team-decisions` plugin, called `second-brain` up to 2.12.0 (V2-D39). The product is `plugin/` (2.13.3, released 2026-12-26). v2 replaced v1 on `main` at
2.0.0; v1 is dropped; its last state is tag `v1-final`. Read v1 with `git show v1-final:<path>` when evidence is
needed; never copy v1 code or rules in.

Before any work, read `docs/v2/00-charter.md`, the status table in `docs/v2/DECISIONS.md`, and the map issue
(`gh issue list --label wayfinder:map`). Then follow `docs/v2/01-process.md`: one decision at a time, the check
written before it runs, and the step gate at the end of every step.

- Decisions live only in `docs/v2/DECISIONS.md`. This overrides the ADR path of `/domain-modeling` and v1's
  "knowledge base is the only home" rule.
- A LOCKED decision is not re-argued. Cite its id. It reopens only when one of its triggers fired.
- Research goes in `docs/v2/research/<date>-<topic>.md`, with sources. The repo is public: no secrets, session ids,
  absolute local paths, email addresses or transcript quotes.
- Probes go in `docs/v2/probes/<decision-id>-<name>/`. The probes up to 2.13 were removed from the branch: the ledger's
  `probes/` links resolve at tag `probes-archive` (up to 2.7.0) or `probes-archive-2.13` (`git show probes-archive-2.13:docs/v2/probes/<path>`). A change to `plugin/` is a build step in
  `docs/v2/06-first-slice.md`: its checks are registered before it is built, and it runs from a copy until they pass.

## Check your work
- Test: `node plugin/test/selftest.mjs` (CI runs it on Linux, macOS and Windows)
- Lint: `claude plugin validate plugin` (the manifests)
- No code comments: `node plugin/test/comments.mjs` (CI runs it; its baseline only falls; `/delete-comment` lowers it)

## Team memory (this repo runs its own plugin)
v2's decisions (`V2-Dnn`) live only in `docs/v2/DECISIONS.md`, as above. `.project-map/` is the plugin's team memory
here: it holds other working rules for this repo, such as release steps, and points to the ledger rather than
copying it. To check a change or a plan, hand it to the `decision-checker` agent, and name the ledger and the step's
registration in `docs/v2/06-first-slice.md`.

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
