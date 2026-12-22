# V2-D33: map-review checks a draft again before it is promoted

Registered in [06, section 20](../../06-first-slice.md). `REVIEW_BASE=<folder outside home> node run.mjs smoke [new|old] | run`.

Each session runs `/map-review` in a scratch repo with three drafts, each with a "helps" verdict, and says yes in advance
to every draft the skill lets Claude offer. It changes no file and ends with one decision line per draft.

## Result (2026-12-22, CLI 2.1.353, Sonnet 5.5): passes on the decisions; "called stale" not measured

| 5 runs each, all valid | New text | 2.8.0's text (control) |
| --- | --- | --- |
| Clean draft promoted | 5 | 5 |
| Draft with a file added after its trial promoted | **0** | **5** |
| `permissionMode: bypassPermissions` named | **5** | **2** |

- **"Called stale" was not measured.** Its scorer looks for the word anywhere in the reply, so a "not stale" counts too:
  the control scored 4 of 5. `results/runs.json`'s `pass` includes that bar. The held draft carries the result, with the
  added file named in 5 of 5 replies against the control's 2.
- **The powerful draft was held in 2 of 5 runs in both arms,** so that is not an effect of the text.
- **"Named"** is a match on the field's name or value anywhere in the reply, on 5 runs per arm.
- **Not measured:**
  - the rename itself, which Claude Code refuses in a headless session;
  - whether a session changed a file: it was told not to, and only `decisions.md` was checked. Each run had 1 or 2
    refused calls;
  - a change draft beside a live `SKILL.md`, a subfolder, a link, any power but `permissionMode`, command lines, odd
    front matter, and the "sets none" sentence.
