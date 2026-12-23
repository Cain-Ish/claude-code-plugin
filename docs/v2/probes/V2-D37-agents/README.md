# Item 7: codebase-guide and memory-curator, each against the plugin without it

Registered in [06, section 31](../../06-first-slice.md). `R8_BASE=<a folder outside the home folder> node run.mjs smoke | live | G|A O|W|P|N |
summary`; clean up with `../V2-D37-parts/run.mjs cleanup`. Windows only. The session runner is [item 5's](../V2-D37-parts/README.md).

- **G**, `questions.mjs`: ten questions on v1's code, each asked twice in two sessions. The code is unpacked from the tag `v1-final` at run time.
- **A**, `maps.mjs`: ten seeded maps, and the script that says what is wrong with a tidied one.
- `results/` has one row a run; a G row is a pair of sessions.
- `run.mjs` needs the plugin that still has the agents: commit `516a9a68`.
- `review.mjs yes | no | plain`: [section 34](../../06-first-slice.md)'s check of `/map-review` on A's maps, after the agents were removed.
