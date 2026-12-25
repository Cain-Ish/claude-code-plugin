# V2-D39: do installs move to the new name? (06, section 63 (b); 2026-12-25, CLI 2.1.353, Windows)

**How.** Two commits in a local bare repo: the tag `v2.12.0`'s tree, and this build's with version 2.13.0. Git's `insteadOf`, set in the environment, sends
`https://github.com/Cain-Ish/claude-code-plugin.git` there, so the CLI sees the real GitHub source. A throwaway `CLAUDE_CONFIG_DIR` for each case. Each: add the
marketplace, install `second-brain@second-brain`, move the bare repo's `main` to the second commit, `claude plugin marketplace update second-brain`, then the steps
below. A session is `claude -p hi --output-format stream-json --verbose --include-hook-events`; its `init` event names the plugins loaded. No login is needed for that.

| Case | After the marketplace update alone | Then | Result |
| --- | --- | --- | --- |
| user | `team-decisions` 2.13.0 loaded, settings moved | `plugin install` | already installed |
| project | no plugin loaded; settings hold the new name | `plugin update team-decisions@second-brain` | "is not installed"; still none loaded |
| project | the same | `plugin install team-decisions@second-brain`, before or after such a session | loaded, session start runs |
| local | no plugin loaded; settings hold the new name | `plugin update` or `plugin install` | loaded, session start runs |
| project, pinned to `#v2.12.0` | `second-brain` 2.12.0 still loaded | `marketplace add` with the new tag, then `plugin install` | loaded, session start runs |

**Not shown:** an interactive session, which may install a missing plugin by itself; auto-update; macOS and Linux; a teammate's fresh clone whose committed settings
still have the old name (a headless session loaded nothing there, and what 2.12.0 does in that case was not run beside it).

A first try gave wrong results for project and local scope: removing the marketplace at user scope, in the same config, had removed those installs too.
