# V2-D37 item 11: `/map-review` against a section of the map's README

Registered and reported in `docs/v2/06-first-slice.md`, section 43. Ten maps ([maps.mjs](maps.mjs)), two turns each, three arms ([run.mjs](run.mjs)); the winning text is [section.md](section.md).

`results/runs.jsonl` has one row a run, `results/summary.json` the bars, `results/pilot.jsonl` the two uncounted runs. Set `R8_BASE` to a folder outside the home folder; clean up with `../V2-D37-parts/run.mjs cleanup`. The arms need a plugin that still has the skill: commit `c0bdc248`.

[ship.mjs](ship.mjs) holds the live checks of the replacement (06, section 44), on the built plugin.
