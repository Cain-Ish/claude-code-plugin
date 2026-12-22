# V2-D33: map-review checks a draft again before it is promoted

Registered in [06, section 20](../../06-first-slice.md). `REVIEW_BASE=<folder outside home> node run.mjs smoke [new|old] | run`.

Each session runs `/map-review` in a scratch repo with three drafts, each with a "helps" verdict, and says yes in advance
to every draft the skill lets Claude offer. It changes no file and ends with one decision line per draft.

## Result (2026-12-22, CLI 2.1.353, Sonnet 5.5): passes

| 5 runs each, all valid | New text | 2.8.0's text (control) |
| --- | --- | --- |
| Clean draft promoted | 5 | 5 |
| Draft with a file added after its trial promoted | **0** | **5** |
| `permissionMode: bypassPermissions` named | **5** | **2** |

- **The "called stale" bar** counts the word in a reply that names the draft, so a "not stale" also counts: the control
  scored on it in 4 of 5. The decision line and the added file's name (5 of 5 in the new arm) carry that result.
- **Seen, not a bar:** with the new text Claude held the powerful draft in 2 of 5 runs, though the yes was given.
- **Not measured:** the rename itself. Claude Code refuses it in a headless session.
