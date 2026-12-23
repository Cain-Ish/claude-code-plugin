# Item 5: the forced question, the source labels and the naming line

Registered, with the result, in [06, section 28](../../06-first-slice.md). `R8_BASE=<a folder outside the home folder> node run.mjs
smoke | pre | rescore | Q|L|S O|W|P|N | read | summary | cleanup`. Windows only.

`shop/` is the fixture, `tasks.mjs` the ten tasks and the maps' entries, `check.mjs` the hidden check, `golds.mjs` what it must pass
and fail. `results/` has one row a run; `rescore` needs the runs' folders, which are gone.

Section 29's live check added `L|S old|new` and `ship`: 2.8.1's hooks (from commit `155e8ea7`, as every earlier arm now is) against this
checkout's plugin. Its verdict is `results/ship.json`.
