---
name: guidelines
description: What research found about getting rules to Claude at low cost. Read it before new research, designing a part, or writing text for Claude.
---
# Guidelines from research

### research that was done
> add also research results as rules for our repo so we wont need to make it again and will be used in repo development as guidelines

- id: research-becomes-guidelines
- source: the user (so before new research, read this file and search `docs/v2/research/`), 2026-12-28
- verified: 2026-12-28 stated by the user

### where the plugin's cost comes from
> Count requests before text: what the plugin costs is mostly the steps it causes, since each request sends the whole context again.

- id: count-requests-first
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 measured here, by requests and tokens (docs/v2/06-first-slice.md, sections 82 and 84)

### how a rule reaches Claude
> Where it all fits, what has to be followed stands in view as one short line that holds the rule itself; the rest is opened only when it is needed.

- id: rule-in-view
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 measured here (docs/v2/06-first-slice.md, section 84); some 30 real decisions fit. Vercel measured, and Lauren Tan and Andrej Karpathy advise, an index in view, which is a step short of this

### shortening a decision
> A decision that is shortened keeps its heading and the remark on its source: without them a short answer can read as its opposite.

- id: shortened-keeps-context
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 found on a real map

### picking decisions for a request
> Do not let a script pick decisions by the words of the request: in 2 of 10 tasks the right one shares none with it.

- id: no-word-ranking
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 measured here, and in October (V2-D22 in docs/v2/DECISIONS.md)

### the order of what is sent
> What is stable is sent first and stays the same within a session, so that the prompt cache keeps it.

- id: stable-text-first
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 advice of the Claude Code team, first-hand; not measured here

### adding text for Claude
> Each line written for Claude has to earn its place against leaving it out: agents do what they are told, so a context file can add 20% or more to the cost.

- id: each-line-earns-its-place
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- verified: 2026-12-28 measured by ETH Zurich on other repos; Lauren Tan's published method tests text in three arms, blind, without results

### an instruction that is repeated
> An instruction that has to be repeated becomes a lint, a test or a script, where one can hold it and the user agrees.

- id: repeated-becomes-a-check
- source: docs/v2/research/2026-12-28-tiny-task-cost.md, 2026-12-28
- status: replaced 2026-12-29 by mistake-made-impossible
- verified: 2026-12-28 advice of Lauren Tan; not measured here

### a mistake or an instruction that comes back
> A mistake made twice, or an instruction repeated, is made impossible at the highest level that works: the design, then types, then a lint whose error names the fix, then a test; text comes last. The check is shown to fail on the real mistake. The user agrees first.

- id: mistake-made-impossible
- source: docs/v2/research/2026-12-29-no-comments.md, 2026-12-29
- verified: 2026-12-29 advice of Lauren Tan (`correct` in pstack); not measured here
