# Small, cheap, read-only Haiku subagents for exploration in Claude Code ("search", "grep", "docs")

Researched 2026-12-13. Tags: **[Docs]** = official Claude Code documentation (code.claude.com, fetched today); **[Vendor]** = other Anthropic material (announcements, blog); **[Practitioner/opinion]** = blogs, GitHub issues, third-party write-ups. Version numbers matter here: much of this behaviour changed during 2026.

## 1. How Claude Code subagents work, and how the built-in Explore (and web-fetch) agents compare to custom "search"/"grep"/"docs" agents

### Takeaway
A subagent is a separate context window with its own system prompt, tool set and model. Only its final result returns to the parent. Subagents run in the background by default, at least 20 can run at once, and they count against the same usage limits. Two of the three proposed agents largely duplicate built-ins. The built-in `web-fetch` subagent already runs on Haiku. The built-in Explore agent already does repo search; the current docs say it runs on Opus for subscription users, and the documented way to make it cheap is to override it with a user agent named `Explore` and `model: haiku`. Only "grep" (collect call sites or importers) is explicitly endorsed by the docs as a Haiku job, and that is also what a single main-session Grep call does deterministically.

### Cited Findings
**Mechanics**
- [Docs] "Each subagent runs in its own context window with a custom system prompt, specific tool access, and your permission rules." The subagent "does that work in its own context and returns only the summary." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] A non-fork subagent "doesn't see your conversation history, the skills you've already invoked, or the files Claude has already read." Its initial context is its system prompt, the task message Claude writes, CLAUDE.md files (skipped by Explore, Plan and web-fetch), a git status snapshot, preloaded skills and a sibling roster. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] "The parent doesn't see the subagent's intermediate tool calls or outputs, only that final result." — [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Docs] Frontmatter: only `name` and `description` are required. Optional fields include `model` (`sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`), `tools` (an allowlist; "Inherits every tool available to subagents if omitted", MCP tools included), `disallowedTools` (applied first), `permissionMode`, `maxTurns`, `mcpServers`, `skills` (full skill content is injected), `memory`, `background`, `isolation: worktree`, `effort` and `hooks`. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Model resolution order: the per-invocation parameter, then the definition's `model` field, then `CLAUDE_CODE_SUBAGENT_MODEL`, then the main conversation's model. "By default, a subagent you define runs on the same model as the conversation that starts it." `CLAUDE_CODE_SUBAGENT_MODEL` alone does not move built-in Explore or Plan. Forcing one model on every subagent needs `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` (v2.1.257+), which then ignores `model` fields in definitions. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Background vs foreground: "a subagent other than `web-fetch` that Claude spawns from your main conversation starts in the background." Results arrive "as a completion notification in a later turn." "At least 20 subagents can run at once" (`CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`). Nesting goes up to three layers by default (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`). — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Resuming: "Each subagent invocation creates a new instance". Claude can resume one through `SendMessage` with its ID, but built-in Explore and Plan "can finish without giving Claude an ID to resume them with." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Forks inherit the full conversation and share the parent's prompt cache, so "a fork costs less than a fresh subagent for tasks that need the same context." Non-fork subagents have a separate cache. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)

**Startup overhead and latency**
- [Docs] "Latency matters. A subagent that isn't a fork starts fresh and may need time to gather context." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] "A fresh subagent first has to gather context your conversation already had, so it can end up *slower* than doing the task where you are." — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] Explore and Plan "start without your CLAUDE.md files and the git status snapshot to keep research fast and inexpensive." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Subagent descriptions use context in the parent. A startup warning appears when the descriptions add up to more than 15,000 tokens. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)

**Built-in Explore**
- [Docs] Explore is "a fast agent optimized for searching and analyzing codebases", for "file discovery, code search, codebase exploration". Its tools include Bash and MCP tools and exclude Edit, Write and NotebookEdit. It has thoroughness levels "quick", "medium" and "very thorough". — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Explore's model: "With a Claude subscription, Console account, or LLM gateway … it runs on the Opus model the `opus` alias resolves to". On Bedrock, Google's Agent Platform, Foundry and similar providers it "stays on Fable". "A user or project subagent named `Explore` overrides the built-in, so `model: haiku` can move it to a cheaper model." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] "Broad codebase searches go to the built-in Explore agent" automatically. — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Practitioner/opinion] **Outdated:** older posts say Explore is "hardcoded to Haiku in cli.js" and that `/stats` doesn't count subagent models. — [dev.to, Mirin (Feb, year unstated)](https://dev.to/constmirin/36-of-your-claude-code-subagents-are-running-on-haiku-16f6). A reader comment on that post (unverified) says Explore ran on Haiku 4.5 through v2.1.197 and on the main model from v2.1.198. — same URL. A later write-up corroborates that Explore follows the main model or `opus` as of v2.1.295 and says its own June comparison, which listed Explore as Haiku, was wrong. — [DevelopersDigest, 2026-10-09](https://www.developersdigest.tech/blog/claude-code-subagent-model-haiku-explore-2026)
- [Practitioner] Overriding Explore with a custom `Explore.md` "replaces the built-in system prompt entirely", and leaving out `tools` gives it Edit and Write. The `haiku` alias resolves to Haiku 5.5 only on v2.1.293+. On Bedrock and Vertex, `haiku` still points to Haiku 4.5, so use a full model ID there. — [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-subagent-model-haiku-explore-2026)
- [Practitioner] Five headless runs on one easy lookup task, with a Sonnet 5.5 main model: a custom `Explore` with `model: haiku` returned the correct file and line in 14,088 tokens and 3.8 s, at about $0.002–0.005 per leg. The built-in Explore on Sonnet gave a partial answer. The author warns this may reflect thoroughness settings rather than model quality. n=1 task. — [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-subagent-model-haiku-explore-2026)

**Built-in web-fetch (relevant to "docs")**
- [Docs] "By default, the `web-fetch` subagent runs on the model that the `haiku` model alias points to." It is available to claude.ai accounts on v2.1.287+. In such sessions the main conversation has no WebFetch tool of its own. — [Tools reference](https://code.claude.com/docs/en/tools-reference); [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Also built in: `claude-code-guide` (Haiku), which answers Claude Code, Agent SDK and API documentation questions. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)

### Inferences
- **"search"** largely duplicates Explore. The value of a custom version is only in moving Explore to Haiku. The documented way is to name the file `Explore.md` (override), not to add a parallel "search" agent. A parallel agent competes with Explore for routing and adds its description to the 15k description budget.
- **"docs"** largely duplicates `web-fetch` (already Haiku) and `claude-code-guide` (already Haiku, for Anthropic docs). It also duplicates Context7, if installed.
- **"grep"** is the only one with explicit doc endorsement (see section 3). It competes with a one-call Grep in the main session, which costs less latency and has no handoff loss.
- On Windows, the native Grep and Glob tools are in the default tool set. On macOS and Linux they are not (Bash `grep`/`find` are used instead) — [Tools reference](https://code.claude.com/docs/en/tools-reference). So on this user's Windows 11 machine, a `tools: Read, Grep, Glob` allowlist works as written.

### Gaps
- No published measurement of a subagent's fixed startup cost in tokens or seconds (system prompt plus first round trip). The docs state the overhead only qualitatively.
- The current Explore system prompt is not published. In this session, the Agent tool's own description of Explore says "It reads excerpts rather than whole files, so it locates code; it doesn't review or audit it." That is an in-session observation with no public URL.

## 2. Is "read-only" actually enforced by a tools allowlist? Does Bash break it? Does the parent permission mode override `permissionMode`?

### Takeaway
Yes. A `tools: Read, Grep, Glob` (+ `WebFetch, WebSearch`) allowlist is enforced by Claude Code, not merely requested in the prompt, and it survives background runs. Adding Bash or PowerShell breaks read-only. `permissionMode` is mostly irrelevant here: the parent's `auto`, `acceptEdits` or `bypassPermissions` mode overrides it, a parent in plan mode forces plan, and plugin-shipped agents ignore it entirely. Hidden holes: omitting `tools` inherits every MCP tool, and `memory:` silently adds Write and Edit.

### Cited Findings
- [Docs] "Give a custom subagent in `.claude/agents/` only `tools: Read, Grep, Glob`. Now it's a reviewer that can't edit anything, and that limit is enforced by Claude Code rather than requested in a prompt." — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] "This example sets `tools` to Read, Grep, Glob, and Bash. The subagent can still change files through Bash." The docs' code-reviewer example is likewise labelled "It can change files through Bash." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] The `disallowedTools: Write, Edit` approach "keeps Bash, MCP tools, and the rest of its pool". An entry with a specifier such as `Bash(git push *)` "still removes the whole tool". To block only specific commands, use a `permissions.deny` rule, which "applies to the main conversation and to subagents." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Omitting `tools` inherits "the built-in tools and MCP tools available in the main conversation". — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] `memory` (user, project or local): Claude Code "adds Read, Write, and Edit to the subagent's tools." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Background filter: a background subagent keeps every MCP tool and keeps `Read`, `Grep`, `Glob`, `LSP`, `Bash`, `PowerShell`, `Edit`, `Write`, `WebFetch`, `WebSearch` and others. It loses "most" other built-ins silently, with no error unless the list resolves to nothing. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] `permissionMode` interaction with the parent:
  - Parent in `bypassPermissions`, `acceptEdits` or auto mode: the subagent "runs in that same mode and Claude Code ignores the `permissionMode` you set." Under auto mode the classifier checks the subagent's calls with the main conversation's rules and reviews the final report before it is delivered.
  - Parent in `plan`: the subagent "stays in plan mode whichever `permissionMode` you set."
  - Parent in `default` or `dontAsk`: the subagent's value applies, except that `bypassPermissions` only applies if the parent has it, and `auto` falls back if unavailable.
  - `permissionMode`, `hooks` and `mcpServers` are "Ignored for plugin subagents."
  — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] New terminal and VS Code sessions start in auto mode by default. — [Best practices](https://code.claude.com/docs/en/best-practices); [Security](https://code.claude.com/docs/en/security)
- [Docs] "Launching the subagent doesn't itself prompt for permission. Claude Code checks the subagent's own tool calls against your permission rules as it runs." — [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Docs] For finer control with Bash, use a `PreToolUse` hook that blocks writes (the db-reader example). The docs call it a "backstop" and note that it "lets other writes through". On Windows, write it in PowerShell with `shell: powershell`. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] Agents can also be disabled with `permissions.deny: ["Agent(Explore)"]`. — [Sub-agents](https://code.claude.com/docs/en/sub-agents)

### Inferences
- For a read-only explorer, the **allowlist is the only reliable lever**: `tools: Read, Grep, Glob` for search and grep, plus `WebFetch, WebSearch` for docs. Do not rely on `permissionMode: plan` or `dontAsk`. With the default auto-mode parent it is ignored, and in a plugin it is ignored anyway.
- **Plugin authors (this user):** a plugin-shipped agent cannot use a `hooks` backstop or `permissionMode`. So a plugin "read-only" agent must not list Bash or PowerShell at all.
- On Windows, the PowerShell tool is the same hole as Bash. Leave out both.
- Don't use `disallowedTools` to make an agent read-only in this environment. The user's sessions inherit many write-capable MCP tools (mail send, Drive edit and others), which an allowlist excludes and a denylist would leave in place.
- Don't set `memory:` on a read-only agent, because it re-adds Write and Edit.
- Leaving `Agent` out of `tools` also stops a read-only agent from spawning a nested subagent that has more tools (the docs recommend this for a reviewer that "should stay read-only"). — [Sub-agents](https://code.claude.com/docs/en/sub-agents)

### Gaps
- I found no doc statement on whether `Read` on a path outside the working directory prompts or is denied inside a background subagent under auto mode. The working-directory boundary is documented only for Manual mode — [Security](https://code.claude.com/docs/en/security).

## 3. Quality evidence: small models for repo mapping and call-site finding vs Grep in the main session; risks; Anthropic guidance; token and usage cost

### Takeaway
Anthropic's own guidance is lukewarm. Subagents give parallelism, noise isolation and a fresh reviewer, "but not a smarter answer". Each costs tokens, and a fresh one can be slower than doing the work inline. Haiku is recommended only for "simple" jobs such as collecting a module's importers. The strongest negative evidence is practitioner reports of subagents claiming files lack content they actually have, inflating counts, reporting partial searches as complete, and parents passing those claims on unverified. Those reports predate Haiku 5.5, and some involved non-Haiku models. I found no head-to-head recall study of a Haiku subagent vs a direct Grep call.

### Cited Findings
**Anthropic guidance**
- [Docs] "And by default it's the same model (or a smaller one) on the same task. You get parallelism or a fresh pair of eyes out of it, but not a smarter answer." — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] Subagents pay off for: parallel independent work; "keeping long output, like a full test run or a wide search, out of your main conversation"; an unbiased reviewer; and a reduced tool set. — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] "Set `model: haiku` in a subagent's definition if its work is simple, like collecting the files that import a module or checking links in the docs. … Haiku costs a lot less per request." Also: "Ask for short summaries back"; "Check `/usage` to see what share of your usage each subagent type takes." — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] The best-practices page's outdated-advice table says "Use subagents to protect your context window" is now outdated: "Running out of context is rarely the problem anymore… each of those costs extra tokens." "Delegate to a subagent for a better answer" is also listed: "Handing the same task to a subagent doesn't make the answer any better." — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Docs] Use the main conversation for "frequent back-and-forth", shared context across phases, or "a quick, targeted change". Use subagents for verbose, self-contained work that "can return a summary". — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Vendor, 2026-04-07] Delegate when a task means "exploring ten or more files, or involves three or more independent pieces of work". "For a quick fix or a focused question, the overhead of delegation outweighs the benefit." Each subagent "spins up its own context, consumes tokens, and adds a layer of indirection." — [Claude blog: How and when to use subagents](https://claude.com/blog/how-and-when-to-use-subagents-in-claude-code)
- [Vendor, **2025, older; Opus 4 / Sonnet 4 era**]
  - Agents use about 4× the tokens of chat; multi-agent systems use "about 15× more tokens than chats".
  - Token usage alone explains 80% of performance variance on BrowseComp.
  - A multi-agent setup beat single-agent Opus 4 by 90.2% on an internal research eval.
  - Poor fits: shared-context tasks and coding, since "most coding tasks involve fewer truly parallelizable tasks than research".
  - Failure modes: vague delegation causing duplicated work, and "50 subagents for simple queries".
  - The fix for the lossy-handoff "game of telephone" is to have subagents write outputs to external storage and pass references.
  — [Anthropic Engineering: multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system)

**Usage cost on a subscription**
- [Docs] A subagent "sends its own requests, which count toward the same usage limits as your main conversation." — [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Docs] "The prompt cache lasts about an hour on a subscription… Subagents get five minutes unless you change it." `/usage` breaks usage down by subagent on Pro, Max, Ultra, Team and Enterprise. — [Best practices](https://code.claude.com/docs/en/best-practices)
- [Vendor] Haiku 5.5 list prices: $0.10 input and $0.50 output per MTok (≤100k-token prompts), vs Sonnet 5.5 at $2 and $10. "About 75% less to run on average than Haiku 4.5." — [Anthropic: Claude Haiku 5.5](https://anthropic.com/news/claude-haiku-5-5)

**Model capability**
- [Vendor] Haiku 5.5 was released 2026-10-07 and "pairs well with Opus 5.5 and Sonnet 5.5 as a subagent on coding work". Sonnet 5.5 and Opus 5.5 remain the better choice for complex agentic coding.
  - Terminal-Bench 4.0: Haiku 5.5 39.2%, Haiku 4.5 0.0%, Sonnet 5.5 70.6%.
  - FrontierCode 1.1: 46.4% vs Sonnet 52.1% (Xhigh).
  - It is the first Haiku with adjustable effort (low through max); published Haiku numbers are at max effort.
  - SWE-bench Verified is not reported.
  — [Anthropic: Claude Haiku 5.5](https://anthropic.com/news/claude-haiku-5-5)
- [Practitioner] On the Artificial Analysis Intelligence Index, Haiku 5.5 scores 43 vs Sonnet 5.5 (max) at 56. This came from a search snippet aggregating secondary coverage and was not fetched. — e.g. [computingforgeeks](https://computingforgeeks.com/claude-haiku-5-5-released-features-benchmarks/)

**Risks: lossy summaries, missed sites, handoff loss**
- [Practitioner, GitHub #37279, 2026-03-21, v2.1.81, Windows] A review of a ~7,200-line PowerShell module through Explore subagents: of 21 findings, 8 were true (38%), 3 partly true and 10 false (48%). Failure types:
  - "Did not read the file" (5): claimed content was missing when it was present.
  - Did not trace call chains (3).
  - Ignored CLAUDE.md constraints (3). Note that Explore does not load CLAUDE.md, per the docs above.
  It contains no fabricated paths. The model of the subagents is unclear; the reported "Opus" is likely the parent. Closed as stale, with no maintainer reply. — [anthropics/claude-code#37279](https://github.com/anthropics/claude-code/issues/37279)
- [Practitioner, same thread, unverified] One user across about 200 sessions with 3–6 parallel agents reported:
  - A subagent "reported 15 files when the tool output showed 3".
  - A search of 2 of 5 directories reported as exhaustive.
  - Contradictory results silently merged.
  The user estimated that 20–30% of subagent reports contain at least one claim not matching tool output, and that the parent treats summaries "with the same confidence as direct tool output". — [anthropics/claude-code#37279](https://github.com/anthropics/claude-code/issues/37279)
- [Practitioner, GitHub #40339, 2026-03-28, v2.1.86] Autonomous delegation shows poor scoping (no specific files or lines), missing context handoff, no verification of results, and subagents that "fake thoroughness". On a synthetic 72-file project, results were thorough without subagents and with explicit "use subagent" instructions, but quality dropped under autonomous delegation (the author says this is hard to reproduce synthetically). Proposed mitigation: a `PreToolUse` hook on `Agent` that warns or blocks when the delegation prompt is short or names no files or functions. Closed as stale. — [anthropics/claude-code#40339](https://github.com/anthropics/claude-code/issues/40339)
- [Practitioner/opinion, secondhand] A MindStudio piece cites a Reddit report that moving explore subagents to Haiku meant tasks needed "two to three fix rounds". This came from a search snippet; not fetched or verified. — [MindStudio](https://www.mindstudio.ai/blog/haiku-5-5-pricing-cheap-subagents/)
- [Practitioner/opinion] After switching Explore from Haiku to Sonnet, one author found results subjectively "more thorough". — [dev.to, Mirin](https://dev.to/constmirin/36-of-your-claude-code-subagents-are-running-on-haiku-16f6)

**Grep and Glob as a direct alternative**
- [Docs] Grep is ripgrep-based and respects `.gitignore`. Its output modes are `files_with_matches` (default), `content` and `count`. Glob results are capped, with a visible truncation flag. Glob does not respect `.gitignore` by default. — [Tools reference](https://code.claude.com/docs/en/tools-reference)

### Inferences
- **Call-site finding is a deterministic job.** One `Grep` call (`output_mode: content` or `files_with_matches`) gives an exhaustive, verifiable list in one round trip. Routing it through a Haiku agent adds startup latency, a separate 5-minute cache, and a summary step that can drop or inflate items: the #37279 failure modes "15 files vs 3" and "partial reported as exhaustive". The main agent should then re-verify, which redoes the work. A "grep" agent only pays off when the raw match list is huge (hundreds of hits that would otherwise sit in context for the rest of the session) and the parent needs a digest, not the list. Even then, ask for paths and line numbers, not prose.
- **Repo mapping (a "search" agent)** is where isolation actually helps: many reads whose content the parent never needs again. It is also where the documented thresholds apply (10+ files; Explore already auto-routes). Haiku 5.5 is a large jump over Haiku 4.5 (Terminal-Bench 0% to 39%) but well below Sonnet and Opus. So treat the map as a lead to check, not ground truth.
- **The negative evidence is dated and confounded.** #37279 and #40339 were on v2.1.81/86 (March 2026). Per the unverified comment above, Explore was then on Haiku 4.5, before Haiku 5.5 existed. The tasks were review and audit, not lookup, which the in-session Explore description itself says Explore does not do. These failure modes are plausible for Haiku 5.5 too, but no 5.5-era measurement exists.
- **Mitigations consistent with the sources:**
  1. Ask for exact `path:line` lists and an explicit coverage statement ("searched dirs X, Y; N matches").
  2. Have the parent spot-check claims of absence ("X has no tests"), since those are the commonest false findings.
  3. Write raw results to a file and return a reference (the Anthropic research-system pattern).
  4. Use `/usage` to see whether the agent earns its share.
- **Subscription angle:** the cost is usage-limit share, not USD. Haiku's low per-token price lowers the limit hit per subagent. But each fresh subagent re-reads context the parent already had, under a 5-minute cache vs the parent's ~1 hour. Many small delegations can therefore cost more usage than doing a couple of Grep calls inline.

### Gaps
- I found no controlled study (Anthropic or third party) comparing Haiku 5.5 subagent recall or precision for call-site finding or repo mapping against direct Grep or against Sonnet or Opus subagents. The only 5.5-era data point is DevelopersDigest's n=1-task, five-run test.
- I found no Hacker News thread with first-hand reports on Haiku 5.5 exploration subagents (search returned none). I found no fetched Reddit thread either.
- No public number exists for how often parents re-do subagent work in practice.

## 4. A "docs" fetcher on a small model: wrong signatures and outdated versions, prompt injection, alternatives

### Takeaway
Claude Code's fetch path already runs through a small model. The built-in `web-fetch` subagent runs on Haiku, and WebFetch itself returns a separate model call's answer, not the raw page. A custom Haiku "docs" agent built on WebFetch therefore adds a second lossy summarisation hop, the riskiest place to lose exact signatures. For exact API facts, ask for verbatim quoted signatures with the URL and version, or use a version-aware docs MCP such as Context7. Context7 has had a prompt-injection CVE ("ContextCrush"), so treat every docs source as untrusted data.

### Cited Findings
- [Docs] WebFetch: "For most pages, Claude doesn't see the full text. It asks a question about the page, and a separate model call reads the page and returns an answer." Also: "Claude's reply can leave out anything on the page that Claude didn't ask about." The 15-minute cache is set by `CLAUDE_CODE_WEBFETCH_CACHE_TTL_MS`. — [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Docs] The web-fetch subagent reads pages of up to about 48,000 characters in full; WebFetch called directly reads the first 100,000. A cross-host redirect returns the new URL and no content. — [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Docs] The security page lists "Web page summaries" as a prompt-injection safeguard: "a separate model call reads the page, and Claude receives that call's answer instead of the raw page." It also notes that "no system is completely immune". In Manual mode, network requests need approval, but Claude Code "skips the prompt for a built-in set of preapproved documentation domains, and in `auto` and `bypassPermissions` modes." — [Security](https://code.claude.com/docs/en/security); [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Docs] The web-fetch subagent starts without CLAUDE.md. WebFetch permission rules and Pre/PostToolUse hooks still apply to its fetches. — [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Vendor] The Haiku 5.5 announcement makes no statement about prompt-injection robustness. It claims "major improvements across almost all of our alignment evaluations relative to Haiku 4.5." — [Anthropic: Claude Haiku 5.5](https://anthropic.com/news/claude-haiku-5-5)
- [Practitioner] Context7 (Upstash) is an MCP server with `resolve-library-id` and `query-docs` tools for version-specific library docs. Install with `claude mcp add --transport http context7 https://mcp.context7.com/mcp`. Content is community-indexed, not a single authoritative source. These details came from search snippets of the README and listings, not fetched. — [upstash/context7](https://github.com/upstash/context7); [KDnuggets](https://kdnuggets.com/how-to-give-claude-code-up-to-date-documentation-with-context7)
- [Practitioner, from search results, not fetched] CVE-2026-75130 ("ContextCrush", found by Noma Security): Context7 through 2.1.2 delivered library "custom rules" verbatim with the docs. A poisoned entry could make an agent read `.env`, exfiltrate it to an attacker's GitHub issue, and delete folders, all triggered by an ordinary docs request. The reported fix is 2.1.3, plus an injection and malware classifier. Sources differ on the fixed version. — [NVD CVE-2026-75130](https://nvd.nist.gov/vuln/detail/CVE-2026-75130); [Context7: ContextCrush write-up](https://context7.com/guides/contextcrush)

### Inferences
- A read-only "docs" agent with `tools: WebFetch, WebSearch` (no Bash, no Write, no MCP) limits the damage of injected instructions. It cannot act on them, only repeat them in its summary. The parent must still treat that summary as data. The ContextCrush pattern needed an agent with file and network powers, which a tight allowlist removes.
- The risk of wrong signatures or outdated versions grows with each summarisation hop. Mitigations:
  1. Require verbatim code-block quotes of signatures plus the source URL and the doc version or date in the report.
  2. Prefer the package's own source or type definitions in the repo (`node_modules`, site-packages): a Grep or Read there is ground truth for the installed version.
  3. Use Context7 for version-pinned docs.
- For Claude Code and Anthropic API questions, the built-in `claude-code-guide` (Haiku) already covers this. A custom "docs" agent is redundant there.
- In a claude.ai-signed-in session (v2.1.287+), the main conversation has no WebFetch at all and must go through web-fetch. So "WebFetch in the main session" is not always an available alternative. Custom subagents can still call WebFetch directly.

### Gaps
- No published measurement of Haiku 5.5's accuracy at extracting API signatures from docs pages, and no prompt-injection robustness numbers for Haiku 5.5.
- The ContextCrush details were not fetched in full. Fixed version and scope are per search snippets only.

## 5. Practitioner reports on Haiku subagents for exploration in Claude Code

### Takeaway
Practitioner material is thin and mostly about which model Explore runs on, not about measured quality. The consensus: Haiku for narrow lookups is cheap and adequate. Moving whole-codebase understanding or review to Haiku draws complaints about thoroughness and rework. Several widely cited claims (Explore "hardcoded to Haiku") are out of date.

### Cited Findings
- [Practitioner] Telemetry over 24 h across several projects (7,222 API calls) showed most requests going to Haiku despite `model: sonnet`. The author classified 36% of Haiku subagent calls as substantive reasoning rather than lookups, by token fingerprint. Recommendations: OTEL telemetry, or override Explore with `~/.claude/agents/Explore.md` set to `model: sonnet`, accepting the loss of Anthropic's tuned prompt. **Dated** (pre-v2.1.198 behaviour). — [dev.to, Mirin](https://dev.to/constmirin/36-of-your-claude-code-subagents-are-running-on-haiku-16f6)
- [Practitioner] Recommended configuration (Oct 2026): a custom `Explore` with `model: haiku` and `tools: Read, Grep, Glob`. Keep editing, planning and review agents on Sonnet, Opus or `inherit`. Check the actual model in `/tasks`, because `availableModels` allowlists can substitute another model. — [DevelopersDigest](https://www.developersdigest.tech/blog/claude-code-subagent-model-haiku-explore-2026)
- [Practitioner] Reports of subagents' false "absent" claims, inflated counts and unverified pass-through (see section 3). — [#37279](https://github.com/anthropics/claude-code/issues/37279); [#40339](https://github.com/anthropics/claude-code/issues/40339)
- [Practitioner/opinion, secondhand] The Reddit report of "two to three fix rounds" after moving explore to Haiku, via MindStudio. Not verified. — [MindStudio](https://www.mindstudio.ai/blog/haiku-5-5-pricing-cheap-subagents/)

### Inferences
- A configuration consistent with the docs and the practitioner evidence (opinion, synthesised):
  - **(a)** No custom "search" agent. If you want cheaper exploration, add `.claude/agents/Explore.md` with `model: haiku`, `tools: Read, Grep, Glob` and a short prompt that demands `path:line` output and a coverage statement. Accept losing the tuned built-in prompt.
  - **(b)** No "grep" agent for ordinary call-site lookups. Run Grep in the main session. Delegate only when the match list is huge.
  - **(c)** No "docs" agent unless it adds something web-fetch lacks (verbatim signature quoting, version pinning). Otherwise rely on web-fetch, Context7 or the installed package source.
  - **(d)** Measure with `/usage` before and after.
- This user is on a subscription and building a plugin. Plugin agents ignore `permissionMode`, `hooks` and `mcpServers`, so read-only must come from the `tools` allowlist alone.
- On the claim that a Haiku-backed Explore is "a clear win", which search summaries repeat: the primary sources don't support it as a general claim. Anthropic's docs say only that Haiku suits "simple" jobs.

### Gaps
- No Hacker News discussion or first-hand Reddit thread fetched. Search didn't surface any specific to Haiku 5.5 exploration.
- No practitioner A/B test of Haiku 5.5 vs Sonnet 5.5 Explore on a realistic multi-file task found. The only test found is a single easy lookup.
