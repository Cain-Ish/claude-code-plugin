# Lauren Tan's no-comments, and what else of pstack fits

2026-12-29. The user: "make a research about it, find her github it exist and adapt her skill (and other if can be useful) to our plugin".

**Source.** Her GitHub account is [poteto](https://github.com/poteto). The skills are pstack, in [cursor/plugins](https://github.com/cursor/plugins/tree/af458a9b16b38f5777f6961c27cd628910380dfa/pstack), MIT, read there at `af458a9b` (2026-12-29), not in one of the ports. Practitioner advice: she publishes no measurements for it.

**Her argument.** Agents copy what the code already holds. A comment that excuses a workaround teaches the next agent to add another, and the comments go stale.

**How `/no-comments` works.** It hands the diff to a reviewer that did not write it, `comment-sicko`. That one deletes comments and marks code to fix, but edits no code. It keeps a short list: licence headers, behaviour forced by something we cannot change, formatter directives, public API docs, links that explain what code cannot. In doubt the comment goes. The main session then fixes the marked code at its root within the scope, reports what is out of scope, and offers a type, a test or a lint for each "do not change this".

| | Hers | Ours until today | Now |
| --- | --- | --- | --- |
| Enforced by | a person runs the skill | CI, no file above its baseline | CI, no comment at all |
| May stay | the short list | 195 old lines | nothing; the reason is in the ledger |
| Who judges | a fresh reviewer | subagents, in batches | a fresh reader |
| A workaround | fix the code | file an issue | fix the code; an issue only if the fix is out of scope |
| "Do not change" | a type, test or lint, then delete | moved to the ledger | a test, then delete |
| Lint suppressions | go, unless the rule is only about style | comments, so counted | comments, so they fail |

**The rest of pstack,** the skills nearest to this repo's work, held against what it already has:

- **[`correct`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/correct/SKILL.md): its order is taken** into the guideline `mistake-made-impossible`, which replaced `repeated-becomes-a-check`. A mistake made twice is made impossible by the design, else by types, else by a lint whose error names the fix, else by a test; text comes last. Each check is shown to fail on a real past mistake.
- **`no-prose`: nothing new.** Text is tested by leaving it out, with the rule set before the run. That is how the parts here are measured (`keep-or-kill`, `each-line-earns-its-place`).
- **`reflect`: not taken.** It mines a session for lessons, as the dream did, which was removed for want of a gain.
- **`interrogate`, `blast-radius`: not taken as skills.** The `devils-advocate` workflow and the reviews through agy do that here. One idea of theirs was taken a day later, below.
- **`show-me-your-work`: not taken.** Its log of decisions is what `docs/v2/06-first-slice.md` and the commit bodies are.

**A second pass, 2026-12-30.** The descriptions of all her skills were read, and twelve skills and playbooks in full. The user took three ideas as guidelines. All three are practitioner advice, without measurements:

- [`blast-radius`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/blast-radius/SKILL.md) and [`interrogate`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/interrogate/SKILL.md): Name the one fact that makes a change safe, and prove it by running the real code; a finding against a change counts once a run shows it. Here a review's finding may still stand on argument alone.
- [`benchmark-checklist`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/benchmark-checklist/SKILL.md) and [`principle-explain-the-number`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/principle-explain-the-number/SKILL.md): Before a measured number is trusted, check that the work really ran, count the errors, and name what limits the result. Repeated and alternated runs were already the habit here.
- [`principle-attack-the-premise`](https://github.com/cursor/plugins/blob/af458a9b16b38f5777f6961c27cd628910380dfa/pstack/skills/principle-attack-the-premise/SKILL.md): When two fixes fail the same check, write down what both assumed and test that before a third.
