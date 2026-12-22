# V2-D37 item 4a: does tailor make better skills than plain Claude?

The terms and the result are in [06, section 23](../../06-first-slice.md). In short: plain Claude made 9 right skills
of 10, so tailor could not lead by the 2 it needed, and its counted runs were not needed.

- `facts.json`: what each request must say, and `requests.json`: Gemini's wording of it (via agy).
- `fixture/`: the ticket service. `checks.mjs`: the hidden checks; run it alone to try them on 67 hand-made results.
- `run.mjs`: `R4_BASE=<a folder outside the home folder> node run.mjs F | pilot | N | T | G | cost | summary | cleanup`.
- `results/`: `pilot-1.jsonl` is the pilot in which plain Claude's write to `.claude/skills/` was refused.
