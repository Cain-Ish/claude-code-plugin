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
