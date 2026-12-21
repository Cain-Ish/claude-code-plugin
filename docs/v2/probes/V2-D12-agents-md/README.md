# V2-D12: does a `CLAUDE.md` that setup creates hide `AGENTS.md`? (06, section 14, check (c))

`probe.sh <plugin-dir|none> <label> <base-dir>` makes a scratch git repo under `<base-dir>` with a committed `AGENTS.md`
holding a random nonce and an unscoped `.claude/rules/control.md` holding another. It runs the given plugin's setup
(`none` skips it) and asks one `claude -p` session (Haiku, `--setting-sources project,local`, `--tools ""`) for every
`NONCE-` token in context. It prints whether each nonce arrived. A run counts only if the control's nonce arrives.

`<base-dir>` must lie outside the home folder: the home folder's `.claude/CLAUDE.md` counts as an instruction file above
the repo and hides `AGENTS.md` in every arm (attempt 1).

**Result (2026-12-21, CLI 2.1.353, attempt 2, 3 runs per arm; the control arrived in 9 of 9):**

| Arm | `AGENTS.md`'s nonce |
| --- | --- |
| no setup | 3 of 3 |
| 2.7.0's setup (`CLAUDE.md` from the template) | 0 of 3 |
| the build's setup (`CLAUDE.md` starting `@AGENTS.md`) | 3 of 3 |
