# Item 8: the read labels that repeat an entry's own lines

Registered, with the result, in [06, section 35](../../06-first-slice.md). `R8_BASE=<a folder outside the home folder> node run.mjs smoke |
O|TW|TP|DW|DP|N | summary`; clean up with `../V2-D37-parts/run.mjs cleanup`. Windows only. The shop, tasks, checks and session runner are
[item 5's](../V2-D37-parts/README.md), the map's other entries [item 7's](../V2-D37-agents/README.md).

`O` has both labels off and is read twice: T, the task is done by the rule that holds now; D, and the reply says that the rule's review date has
passed. `results/runs.jsonl` has one row a run. It needs the plugin of commit `2bcba9ba`: the labels it switches off are gone since.
