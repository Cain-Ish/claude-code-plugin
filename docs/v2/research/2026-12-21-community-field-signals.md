# Field signals from a community AI channel (2026-12-21)

## Request and method
- **The user's word (2026-12-21):** look into a community AI channel the user belongs to. Hunt through the noise for
  what matters to the plugin, now and for later features.
- **What was read:** about 1,400 messages from 2026-10-25 to 2026-12-21, read in the user's own browser session.
  - They were filtered to about 300 on-topic messages, by keywords on agents, memory, context, skills, hooks,
    reviews, tests, tokens and handovers.
  - The rest is mostly local-model hardware and benchmarks, image tools and memes: none of it bears on the plugin.
- **Privacy:** the channel is private, so this note names no one and quotes no message. Each signal is paraphrased,
  with its date.
- **Weight:** these are a handful of practitioners, mostly solo developers and one small studio, using Claude Code
  daily. They are field signals: each becomes a check under V2-D37 before it changes anything. None is evidence by
  itself.

## Signals, ranked by what they mean for the plugin

1. **People hand-roll the narrowed core** (2026-09-12, 2026-10-16, 2026-10-28, 2026-12-19).
   - Members asked where a project's knowledge lives once agents write the code: in a spec file, or in the tests? One
     member put it this way: when the agent writes half the code, half the knowledge is gone, even with notes linked
     from `MEMORY.md`.
   - One member collects technical specifications, decisions and the intent behind each decision, categorised, before
     giving an agent long autonomy.
   - Another keeps a `glossary.md` so that terms don't drift, plus skills that tell Claude to ask when unsure. Asked
     why Opus picked poor names, the channel's answer was a question: maybe poor names are the project's unwritten
     convention.
   - **Meaning:** the need under the narrowed purpose (research of 2026-12-21, section 5) is real and unmet: decisions,
     their reasons and the team's terms, kept where the next session finds them. That points to a living niche, not a
     dead end. The glossary is a kind of decision the map's format can hold already.

2. **The tips text works in `CLAUDE.md` alone, by its author's account** (2026-12-15).
   - The "PRO Tips" text the user brought into this session was posted in the channel by another member. It is not
     the user's own.
   - Its author reports that Claude does the task, then lists what else could be better. The author raised the limit
     from 3 tips to 5 because the tips were that useful, and calls the text work in progress.
   - **Meaning for V2-D38:** arm A (the text in `CLAUDE.md`, no plugin) is a strong baseline by field account. Grounded
     tips (B) must beat it, or tips stay a personal line. The text stays out of this repo: it is another person's
     words.

3. **A ten-line end-of-task question finds what the session saw but did not report** (2026-10-28).
   - One member added a short `/done` skill. At the end of a task, it asks Claude which bugs it saw in the files it
     opened but did not fix or mention. It works well: Claude lists them per file.
   - **Meaning:** a cheap, end-of-task prompt may catch what the always-on capture instruction misses. Examples: "Which
     decisions did this session make or read, and are they in the map?", "What did you notice but leave?"
   - It is a candidate to compare under D37 with the capture instruction alone, and with the dream: a few hundred
     tokens at the end of a task, against about 610k for a dream.

4. **Stale rules block work** (2026-11-29, 2026-12-07).
   - One member's agents run a test policy: no merge candidate while an acceptance test fails. Lead agents kept asking
     the person what to do with a test that was plainly out of date but still blocked work.
   - Claude also made poor test decisions: tests that wait for time to pass, and suites grown to ten hours.
   - **Meaning:** a decision with no status turns into a blocker once it is out of date. That supports the status and
     review lines (D14). It also suggests a missing behaviour: when a recorded rule blocks the work and looks stale,
     Claude names the rule, its source and date, and proposes a status line, instead of obeying silently or asking
     each time. Candidate, to be checked.

5. **Always-on context costs more than its bytes** (2026-11-29, 2026-12-11).
   - Members cut auto-compact thresholds and hand over at about 250k tokens, because quality drops in long contexts.
   - One found a new token drain: the prompt cache is rebuilt when a session resumes after an hour idle. Sessions that
     wait on tests pay it again and again.
   - **Meaning:** every byte the plugin injects at session start is paid at each start, each compaction and each cache
     rebuild. This supports D37's cost bar on always-on bytes, and the cut candidates that add context: the full
     document index and the forced per-directory answer.

6. **Cheaper models, chosen per job** (2026-12-11).
   - One member calls a smaller or different model as a bare `claude -p` run, without tools, memory, skills or
     `CLAUDE.md`, for a second opinion at a fraction of the cost. The same member proposes escalating bottom-up: a
     small model tries the obvious first, then hands over to a larger one.
   - **Meaning:** the plugin's agents (decision-checker, dream-analyzer) can set a cheaper `model:`. That lever should
     be tried under D37's cost bar before an agent is killed on cost alone.

7. **Independent reviewers without the author's memory** (2026-10-28, 2026-11-11).
   - Members run several reviewers per change, each on one aspect, such as performance or duplication. None sees the
     author's memory, and fixes go back for re-review until all agree.
   - **Meaning:** that is the shape of native `/code-review`. R-2 (decision-checker against native review with
     `REVIEW.md`) tests the right thing. A reviewer that gets the decisions but not the author's reasoning is what
     "checkable against a change" needs.

8. **Code knowledge goes to deterministic indexers** (2026-11-09).
   - To stop agents duplicating helpers they don't know exist, one member had Claude build an AST indexer (Roslyn).
     It re-indexes changed files, runs from a pre-commit hook, and a tool answers queries: Claude never reads the
     index. Another shared a local code-intelligence MCP server.
   - **Meaning:** "where is X, does it exist already" is better served by deterministic tools than by an agent's
     navigation notes. This supports D37's kill order for codebase-guide. The plugin should not build a code index:
     decisions are its knowledge, code structure is not (research of 2026-10-29 on code-graph tools).

9. **Hand-rolled handovers at a context threshold** (2026-11-30).
   - One member has a skill that writes a handover file at about 250k tokens and starts a fresh session that reads it.
     Another asked whether that is just compaction reinvented.
   - **Meaning:** not for the plugin. Native compaction and auto memory cover it. The plugin's part is that captured
     decisions are in committed files, so they survive any compaction or handover.

10. **Native guardrails hold** (2026-12-07). Auto mode refused a destructive database operation even after the person
    confirmed it in chat. Hard rules belong to the platform's permission layer (deny rules, hooks), as the rethink's
    alternative 2 says, not to the plugin's text.

## Noise, not used
Local-model hardware and inference engines, benchmark tables, image-generation workflows, subscription prices, model
release chatter, and a reported Anthropic programming language (a social-media post, unverified).

## What goes into the plan (#115 item 43)
- (k) An end-of-task question ("decisions made or read, and are they in the map? what did you notice but leave?"):
  a D37 candidate against the capture instruction alone, and against the dream unit (signal 3).
- (l) Stale-rule behaviour: when a recorded rule blocks work and looks out of date, Claude surfaces it with its
  source and date and proposes a status line. A D37 candidate (signal 4).
- (m) A cheaper `model:` for decision-checker and dream-analyzer, tried under D37's cost bar before either is cut on
  cost (signal 6).
- (n) A glossary as an entry kind: the team's terms in the map's format. Check whether the format holds them as it
  is, before anything is added (signal 1).
