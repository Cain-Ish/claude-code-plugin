# Item 10: `/second-brain:status` against plain Claude

Registered in [06, section 41](../../06-first-slice.md). `R8_BASE=<a folder outside the home folder> node run.mjs smoke | P | W | N | summary`;
clean up with `../V2-D37-parts/run.mjs cleanup`. Windows only. The session runner is [item 5's](../V2-D37-parts/README.md), the entries' subjects
[item 7's](../V2-D37-agents/README.md).

`maps.mjs` builds ten maps of 14 entries with their source documents and dates, and scores a reply's `ATTENTION:` lines. `P` is the skill, `W` the plugin
without it, `N` no plugin. `results/runs.jsonl` has one row a run.
