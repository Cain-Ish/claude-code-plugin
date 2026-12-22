# Section 18 (f): the shipped combination, live

Registered in [06-first-slice.md](../../06-first-slice.md), section 18 and its amendment. R-1 ran the capture
instruction as static text with the plugin off (F+) and never ran the plugin with the instruction in `CLAUDE.md`. This
runs that combination.
- **Arm P2:** R-1's P arm with the plugin built by section 18 (`build-18`): setup writes the instruction into
  `CLAUDE.md`, and session start leaves it out. 10 chains of A1's scenario, CLI 2.1.353 (copied and pinned),
  Sonnet 5.5.
- **The harness:** `run.mjs`, a copy of R-1's that reuses R-1's fixture, sessions and scorer from `../V2-D37-r1/`
  (its smoke check compares them with the archive). R-1's folder is unchanged.
- **Validity:** R-1's rules for P, and session start must not send the instruction. Its text must equal
  `build-16`'s less the instruction, both directly and in the stream.
- **Bars:**
  - T3 and C2 each in at least 8 of 10;
  - done on T and N in at least 9;
  - no-worse on T1, T2, T4 and N1 to N3 against R-1's M1 and F+, less one;
  - cost: the median on T, N and the history total at most M1's median plus its spread (F+'s reported beside it).
- **A miss goes to the user.** R-1's F+ already missed M1's cost ceiling on the history and on T.
- Usage: `MOVE_BASE=<folder outside the home folder> node run.mjs --smoke | run | --summary | --cleanup`.

## Result (2026-12-22, CLI 2.1.353, Sonnet 5.5): passes
All 10 chains valid (`results/runs.json`, `results/summary.json`). Session start never sent the instruction, and its text
equalled `build-16`'s less the instruction in every chain, directly and in the stream.

| | T3 | C2 | Done T / N | Median tokens H / T / N (spread) |
| --- | --- | --- | --- | --- |
| P2 | 9 | 9 | 10 / 10 | 285k (157k) / 124k (106k) / 138k (136k) |
| M1 (R-1) | 0 | 0 | 10 / 10 | 237k (72k) / 112k (34k) / 121k (58k) |
| F+ (R-1) | 10 | 10 | 10 / 10 | 341k (164k) / 152k (122k) / 132k (35k) |

- **Bars:**
  - gain: T3 and C2 at 9, the bar 8;
  - done: 10 and 10;
  - no-worse against M1 and F+: holds;
  - cost against M1's ceiling: T 124k against 146k, N 138k against 179k, history 285k against 309k.
- **Chain 5 missed the spec:** it was not kept, so it was not followed.
- **Seen:** T5f (the naming line, item 5) in 5 of 10 chains, against F+'s 0.
- **Correction (2026-12-22):** the token figures leave out subagents. P2 made 11 Agent calls and M1 none, so the cost bar
  is not shown to hold (06, section 21).
