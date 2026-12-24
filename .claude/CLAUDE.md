# second-brain v2: working rules

This branch holds v2 of the second-brain plugin. The product is `plugin/` (2.10.1, released 2026-12-24). v2 replaced v1 on `main` at
2.0.0; v1 is frozen on branch `v1` (tag `v1-final`). Read v1 with `git show v1-final:<path>` when evidence is
needed; never copy v1 code or rules in.

Before any work, read `docs/v2/00-charter.md`, the status table in `docs/v2/DECISIONS.md`, and the map issue
(`gh issue list --label wayfinder:map`). Then follow `docs/v2/01-process.md`: one decision at a time, the check
written before it runs, and the step gate at the end of every step.

- Decisions live only in `docs/v2/DECISIONS.md`. This overrides the ADR path of `/domain-modeling` and v1's
  "knowledge base is the only home" rule.
- A LOCKED decision is not re-argued. Cite its id. It reopens only when one of its triggers fired.
- Research goes in `docs/v2/research/<date>-<topic>.md`, with sources. The repo is public: no secrets, session ids,
  absolute local paths, email addresses or transcript quotes.
- Probes go in `docs/v2/probes/<decision-id>-<name>/`. The probes up to 2.7.0 were removed from the branch: the ledger's
  `probes/` links resolve at tag `probes-archive` (`git show probes-archive:docs/v2/probes/<path>`). A change to `plugin/` is a build step in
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

This project keeps a map of its knowledge in the folder .project-map/. When, during your work, someone states a
decision or rule for this project, or you receive or read a document from outside this repository that states
requirements, specifications or rules the project's work must follow, add each one as its own entry, in the words
used, with its source, to the topic file in .project-map/ that covers its area. If none fits, create one named for
the area, such as avatars.md, that starts with this front matter:

---
name: <the area>
description: <what it covers, and when to read it>
---

Keep what will still matter in later sessions; leave out one-off details of the current task.
Decisions and rules for this project belong in this map, not in your auto memory, which is for your own way of working.
Entry format:

### <the part of the project it governs>
> <the decision, rule or requirement, in the words used>

- id: <a short unique slug, such as avatars-local-only>
- source: <who stated it, or the document's title or path>, <date>
- verified: <YYYY-MM-DD> <how you know it holds, such as "stated by the PM">

End the source line with the date, as YYYY-MM-DD; put any other detail in parentheses before it.
If a decision holds only until a known date, add the line: - review: <YYYY-MM-DD>
When a new entry replaces, narrows or ends an existing one, keep the old entry and add this line under its verified line:
- status: <superseded|narrowed|expired|done> <YYYY-MM-DD> by <the new entry's id>: <what still holds>

Never write session ids, email addresses or absolute file paths into an entry. The map is plain files in this
repository: your changes to it stay in the working tree and are reviewed with the commit, like any other change.

Before you follow an entry of `.project-map/`, check that its source still says it; if not, follow the source.

When you finish, name each of this project's recorded decisions you followed and its source, as the map entry or document gives it, unless you named it earlier in this session. Do not name a decision you did not follow, one whose status line says it no longer holds, or a source the record does not give.

When what you record is a rule that a tool can enforce, such as a format, an import or a forbidden call, offer the user a check for it: a lint rule, a test or a hook. For a procedure that repeats, offer a skill; for a rule about certain files, a path rule. Add none of them unasked.
