# Effectiveness of a CLAUDE.md "when to consult the advisor" rule

Rule under study: "consult the advisor before approving a plan, after the second occurrence of the same error, and before declaring a task finished."
Research date: 2026-12-13. Unless marked otherwise, sources are current Anthropic docs fetched on that date. Where a source is older, its date is given. Each section separates documented facts (Cited Findings) from opinion (Inferences).

## 1. How reliably does Claude follow CLAUDE.md, especially "do X at moment Y" triggers? Hooks vs. instructions

### Takeaway
Anthropic's own docs say CLAUDE.md is advisory context, not enforced configuration. They name exactly this kind of instruction ("must run at a specific point") as the case to move into a hook. Compliance is high but not guaranteed. It drops with longer files, vague wording, and conflicting rules. Project-root CLAUDE.md is documented to reload after compaction, and user-level CLAUDE.md appears to reload as well. So loss after compaction is probably not the main risk for this rule. Whether the model notices the trigger moment is the main risk.

### Cited Findings
- "Claude treats CLAUDE.md files and auto memory as context. They aren't enforced configuration." ... "The more specific and concise your instructions, the more consistently Claude follows them." — [Claude Code docs: memory](https://code.claude.com/docs/en/memory)
- CLAUDE.md "is delivered as a user message after the system prompt, not as part of the system prompt itself. Claude reads it and tries to follow it, but there's no guarantee of strict compliance, especially for vague or conflicting instructions." — [memory: troubleshooting](https://code.claude.com/docs/en/memory)
- Direct guidance for timing rules: "If the instruction is something that must run at a specific point, such as before every commit or after each file edit, write it as a hook instead. Hooks execute as shell commands at fixed lifecycle events and apply regardless of what Claude decides to do." — [memory: troubleshooting](https://code.claude.com/docs/en/memory)
- Size guidance: "target under 200 lines per CLAUDE.md file. Longer files consume more context and reduce adherence." Imports don't reduce the cost. Contradicting instructions: "Claude may pick one arbitrarily." — [memory: write effective instructions](https://code.claude.com/docs/en/memory)
- Best-practices doc splits instructions into non-deterministic (prompt, CLAUDE.md, skill: the model "usually follows your commands ... but there's no guarantee") and deterministic (hook, deny rule, managed setting: the harness "applies this every time"). Its table places "When it's done" checks as non-deterministic: "A request for evidence, `/goal`, `/code-review`". The deterministic ones are "Tests, typecheck, a `Stop` hook, CI". — [Claude Code best practices](https://code.claude.com/docs/en/best-practices)
- "If you keep adding emphasis to a CLAUDE.md line and Claude still misses it, that's a sign the line belongs in a hook." Also: "piling on emphasis mostly makes Claude over-apply the rule." — [best practices](https://code.claude.com/docs/en/best-practices)
- "A `prompt` or `agent` hook asks another model to decide, so it isn't deterministic either. For real enforcement, use a `command`, `http`, or `mcp_tool` hook." — [best practices](https://code.claude.com/docs/en/best-practices)
- Compaction: "Project-root CLAUDE.md and unscoped rules: Reloaded from disk". "Context that hooks added earlier: Summarized with the rest of the conversation". "SessionStart hooks that match the `compact` source: Claude Code runs them and adds their output to the compacted context". Path-scoped rules and nested CLAUDE.md get summarized away. — [Explore the context window: what survives compaction](https://code.claude.com/docs/en/context-window)
- The same page's worked example says that after `/compact` the "Before you type" rows remain in context, and that list includes `~/.claude/CLAUDE.md`. — [context-window](https://code.claude.com/docs/en/context-window)
- Long-context instruction-following research (older, mostly pre-2026 models):
  - IFScale (July 2025, NeurIPS 2025) tested 10 to 500 simultaneous keyword-inclusion instructions. The best frontier models reached about 68% at 500. Models showed "bias towards earlier instructions" and distinct decay patterns (threshold, linear, exponential). — [arXiv 2507.11538](https://arxiv.org/abs/2507.11538)
  - Li et al. (2024) report "significant instruction drift within eight rounds" for LLaMA2-chat-70B and GPT-3.5 and attribute it to attention decay over the system prompt. — [arXiv 2402.10962](https://arxiv.org/abs/2402.10962). From search snippet only; the models are old.
  - Counterpoint: "Drift No More?" (Oct 2025) argues that drift reaches bounded equilibria rather than growing without limit. — [arXiv 2510.07777](https://arxiv.org/html/2510.07777v1). From search snippet only.

### Inferences
- A three-trigger rule is short and specific, which by Anthropic's own criteria favours adherence. The weak point is that "at moment Y" triggers need the model to notice that Y is happening. "Same error twice" and "finished" are judgements, not events. Anthropic's docs explicitly steer this class of rule to hooks.
- The context-window worked example implies user-level CLAUDE.md is also reloaded after compaction, even though the survival table doesn't list it by name.
- IFScale is only loosely relevant here: it measures how many instructions a model can hold, not whether it acts on timing triggers.
- After compaction the rule text survives, because it sits in CLAUDE.md. Earlier hook-injected reminders do not survive, because they are summarized. So per-event injection (a hook firing at the moment) beats a one-time reminder.

### Gaps
- No Anthropic or third-party measurement exists of CLAUDE.md compliance rates for timing triggers specifically, on current models. The decay papers use old models and different task types.
- The survival table doesn't name user-level `~/.claude/CLAUDE.md` explicitly. Its reload is inferred from the worked example.

## 2. Does the advisor tool already tell the model when to call it? Is the CLAUDE.md rule redundant or reinforcing?

### Takeaway
Largely redundant. The advisor's built-in prompting already names nearly the same three moments: before committing to an approach, when errors recur, and before declaring done. Anthropic's own measurements show that extra timing nudges help weaker executors (Haiku), do nothing measurable for Sonnet, and slightly hurt Opus. Nudging an early call can lower scores.

### Cited Findings
- Claude Code advisor page: Claude "tends to consult before committing to an approach, when an error keeps recurring, and before declaring a task done, but the timing is model-driven rather than rule-based." Also: "There is no setting to cap or force advisor calls; if you want Claude to consult more or less often during a task, say so in your instructions." — [Claude Code docs: advisor](https://code.claude.com/docs/en/advisor)
- The page's intro example moments are "before committing to an approach, when stuck on a recurring error, or before declaring a task complete". The use cases it lists include "debugging sessions where an error keeps recurring, and tasks you want independently checked before Claude declares them done." — [advisor](https://code.claude.com/docs/en/advisor)
- API docs: "The advisor tool ships with a built-in description that nudges the executor to call it near the start of complex tasks and when it hits difficulty. For research tasks, no additional prompting is typically needed." — [Claude API docs: advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool) (beta `advisor-tool-2026-03-01`)
- The API docs' suggested system prompt for coding says: "Call advisor BEFORE substantive work ... Also call advisor: When you believe the task is complete ... When stuck — errors recurring, approach not converging, results that don't fit. When considering a change of approach." and "call advisor at least once before committing to an approach and once before declaring done." — [advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool)
- Measured effects of extra timing prompts — [advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool):

  | Intervention | Effect reported |
  |---|---|
  | Mid-conversation nudge, Haiku 4.5 executor | "raised task pass rates by roughly 7 percentage points" |
  | Same nudge, Sonnet | "no measurable effect" |
  | Same nudge, Opus | "slightly lowered pass rates" |
  | Nudge at turn 2 where the baseline first call was turn 7 or later | "correlated with a 3 to 4 percentage-point task-performance drop" |
  | Haiku coding "hard rule" (advisor before first write) | +~7.5 pp on an internal coding benchmark, but "cost roughly 4 percentage points of accuracy" on browse comprehension |
  | Opus checkpoint ("call advisor for design, architecture, and risk questions") | +7 to 10 pp on under-calling tasks, but Opus then over-called; "net effect was roughly flat on a mixed workload"; docs say "Do not add it as a default" |

- Advisor strategy blog (Apr 9, 2026): "The executor model decides when to invoke it." Results: Sonnet 4.6 + Opus 4.6 advisor scored +2.7 pp on SWE-bench Multilingual at 11.9% lower cost per task. Haiku 4.5 + Opus advisor scored 41.2% vs 19.7% solo on BrowseComp. — [The advisor strategy](https://claude.com/blog/the-advisor-strategy)

### Inferences
- Observed, not documented: in a Claude Code (Agent SDK) subagent session on 2026-12-13, the system prompt contained an "Advisor Tool" block identical to the API's suggested coding prompt. This suggests Claude Code itself injects that prompt, so the CLAUDE.md rule would duplicate text already in context.
- The CLAUDE.md rule restates the built-in timing. If the main model is Opus-class, the only evidence available suggests a neutral to slightly negative effect from extra timing prompts. That evidence comes from older model generations. On a Haiku main model it plausibly helps.
- The rule's distinct contribution is the specific "second occurrence" threshold. The built-in prompt only says "errors recurring." The threshold is a sharpening, not a new trigger.
- A rule that makes Claude consult *less* in some cases (e.g. "skip the advisor on short reactive tasks") would match Anthropic's evidence better than one that adds triggers.

### Gaps
- No measurement of a CLAUDE.md-placed (user message) timing rule as opposed to a system-prompt nudge. Anthropic's numbers come from system prompt and mid-conversation nudges.
- No published numbers for Opus 5.x or Fable as executor. The quoted numbers name Haiku 4.5, Sonnet, and Opus without generation detail, apart from the 4.6 blog results.
- The exact built-in tool description text is not published.

## 3. Evidence for the three triggers: plan review, escalation after repeated errors, verification before completion

### Takeaway
All three moments match documented agent failure modes. Premature "done" and missing verification are the best supported. But the literature says reviews by another LLM on the same transcript help mainly when paired with real external feedback (tests, execution). Trigger 1 as worded ("before approving a plan") is defective in Claude Code, because the user, not the agent, approves plans.

### Cited Findings
- MAST taxonomy (arXiv 2503.13657 v3; 1642 annotated traces from 7 multi-agent frameworks) — [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/html/2503.13657v3):
  - FM-1.3 step repetition, "Unnecessary reiteration of previously completed steps": 15.7%
  - FM-1.5 unaware of termination conditions: 12.4%
  - FM-3.1 premature termination: 6.2%
  - FM-3.2 no or incomplete verification: 8.2%
  - FM-3.3 incorrect verification: 9.1%
  - The three task-verification modes sum to 23.5%. That total is my own calculation, not a figure the paper reports.
  - Prevalence figures differ between arXiv versions.
  - Intervention: adding "a high-level task objective verification step" to ChatDev gave "+15.6% improvement in task success." But "the presence of a verifier is not a silver bullet."
- Anthropic (Nov 26, 2025) reports "Claude's tendency to mark a feature as complete without proper testing" and "Claude declares victory on the entire project too early." It fixed this with a JSON feature list plus end-to-end testing tools ("dramatically improved performance"). — [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents)
- Best practices: "Claude stops when the work looks done. If it has nothing to run that tells it whether the work actually is done, 'looks done' is all it has to go on." It recommends giving Claude "a check to run". — [best practices](https://code.claude.com/docs/en/best-practices)
- Self-correction survey (Kamoi et al., 2024): self-correction works well when reliable external feedback is available. No prior work shows reliable intrinsic self-correction via in-context prompting in general tasks, and the hard part is generating the feedback, not applying it. — [arXiv 2406.01297](https://arxiv.org/abs/2406.01297). Paraphrased from a search snippet; dated 2024.
- Loop detection in practice: the OpenHands stuck detector flags 4 identical action-observation pairs, and (per a GitHub issue) 3 identical action-error cycles. Thresholds became configurable because hardcoded values misfired on legitimate polling. — [OpenHands SDK: agent stuck detector](https://docs.openhands.dev/sdk/guides/agent-stuck-detector); [OpenHands issue #762](https://github.com/OpenHands/software-agent-sdk/issues/762). From a search snippet; pages not opened.
- IBM/Berkeley recommend explicit stop conditions plus loop detectors for repeated tool calls or actions. — [HF blog: IT-Bench and MAST](https://huggingface.co/blog/ibm-research/itbenchandmast). Paraphrased from a search snippet.
- The advisor docs' own placement guidance: "an early first advisor call, after a few exploratory reads" and, for difficult tasks, "a final advisor call after file writes and test outputs are in the transcript." — [advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool)
- In Claude Code, `ExitPlanMode` "Presents a plan and asks the user to approve it before Claude leaves plan mode." — [hooks reference](https://code.claude.com/docs/en/hooks)

### Inferences
- MAST studies multi-agent frameworks (ChatDev, MetaGPT and others). Its prevalence figures may not carry over to a single-agent Claude Code session.
- Anthropic's harness fix was external checks, not more self-review.
- **Trigger 1 wording defect:** the agent never "approves a plan". It presents one (ExitPlanMode), and the user approves it. Read literally, the trigger may never fire. It should read "before presenting a plan (ExitPlanMode) or committing to an approach." That also matches the built-in "before committing to an interpretation."
- **Trigger 2 threshold:** "second occurrence" is more aggressive than OpenHands' 3 error repeats. That suits a costly advisor only if "same error" is judged strictly. A recurring identical error is a cheap, strong signal, but many real loops are near-repeats (same root cause, different message), which a literal count misses.
- **Trigger 3 is the best supported of the three**, but an advisor reading the same transcript is not ground truth. Evidence favours "make it durable, run the real check (tests, typecheck), then advisor" over the advisor alone. The advisor's suggested prompt already requires the deliverable to be durable first.

### Gaps
- No study found that isolates "consult a stronger model after N repeated errors" as an intervention with measured gains.
- No study compares plan review by a stronger model against no review in Claude Code specifically. Anthropic's advisor gains are aggregate, not broken down by trigger.

## 4. Can "second occurrence of the same error" be self-detected, or does it need a hook? Which hook events could enforce each trigger?

### Takeaway
Hooks can detect and nudge, but they cannot force an advisor call. The advisor is a server tool the model chooses to call. The workable pattern is a command hook that detects the moment and injects text such as "consult the advisor now". PostToolUseFailure is a good fit for trigger 2 (tool failures only). PreToolUse on ExitPlanMode fits trigger 1. Stop is a noisy fit for trigger 3, because it fires at the end of every response.

### Cited Findings
- Hook events include PreToolUse, PostToolUse, PostToolUseFailure, PostToolBatch, Stop, SubagentStop, TaskCompleted, PreCompact/PostCompact, SessionStart (matcher `compact`), UserPromptSubmit, and others. — [hooks reference](https://code.claude.com/docs/en/hooks)
- `additionalContext` can be returned by PreToolUse, PostToolUse, **PostToolUseFailure**, PostToolBatch (placed "next to the tool result"), Stop, SubagentStop, SessionStart, UserPromptSubmit, and others. — [hooks](https://code.claude.com/docs/en/hooks)
- **PostToolUseFailure input:** `tool_name`, `tool_input`, `tool_use_id`, `error`, `is_interrupt`, `duration_ms`, `session_id`. "The `error` string is generally the same text Claude receives ... Its format varies by tool and failure. Key your hook on `tool_name`, `is_interrupt`, and the `Exit code N` first line; treat the rest of the string as display text, not a stable format." — [hooks](https://code.claude.com/docs/en/hooks)
- **PreToolUse on ExitPlanMode:** PreToolUse matches `ExitPlanMode`. Claude Code injects `plan` (Markdown) and `planFilePath` into the hook input. PreToolUse can `allow`/`deny`/`ask`/`defer` with a reason. — [hooks](https://code.claude.com/docs/en/hooks)
- **Stop:** "Runs when the main Claude Code agent has finished responding." It can return `decision: "block"` with a required `reason` ("Tells Claude why it should continue") or `additionalContext`. The input includes `stop_hook_active` and `last_assistant_message`. There is an "8-consecutive-continuation cap", which resets when Claude calls a tool. Stop can't keep Claude working when structured output ends the turn. — [hooks](https://code.claude.com/docs/en/hooks)
- `transcript_path` "is written asynchronously and may lag the in-memory conversation". Use `last_assistant_message` instead for final text. — [hooks](https://code.claude.com/docs/en/hooks)
- Prompt hooks (`type: "prompt"`, single LLM evaluation) and agent hooks (`type: "agent"`, a tool-using verifier subagent) are supported on PostToolUseFailure, PreToolUse, Stop, TaskCompleted, and others. The best-practices doc calls them not deterministic. — [hooks](https://code.claude.com/docs/en/hooks); [best practices](https://code.claude.com/docs/en/best-practices)
- `/goal` is "a built-in shortcut for a session-scoped prompt-based Stop hook." — [hooks](https://code.claude.com/docs/en/hooks)
- Advisor: "You choose which model acts as the advisor, and Claude decides when to call it"; "There is no setting to cap or force advisor calls". — [advisor](https://code.claude.com/docs/en/advisor). API side: `max_uses` caps calls per turn; there is no conversation-level cap and no force option. — [advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool)

### Inferences
- **Self-detection** of "second occurrence" depends on the model comparing the current error against earlier ones in context. That is plausible for identical errors in a short window, and weaker after compaction, because earlier tool results are summarized. No source measures it.
- **Trigger 2 hook design (feasible):** a command hook on PostToolUseFailure keys on `tool_name` plus the first line of `error` (e.g. `Exit code 1`) plus a normalized command, keeps a per-`session_id` counter in a file, and returns `additionalContext: "Same failure seen twice — consult the advisor before retrying."` on the second match. Limits:
  - It only fires on tool failures. Logic errors, failing assertions inside a passing command, and wrong-answer loops never trigger it.
  - The "Exit code N" key is coarse. Many different failures share exit code 1, so you'd need to also hash part of the error text and accept some noise.
- **Trigger 1 hook:** PreToolUse on `ExitPlanMode` can `deny` with reason "consult the advisor on this plan, then present it again", or add context. It can't verify a consultation happened unless it parses the transcript for an advisor call.
- **Trigger 3 hook:** a Stop hook fires on every response, including chat answers and questions, so an unconditional "consult the advisor" would be noise and costly. It needs a condition, e.g. files were edited this session and no advisor call has appeared since the last edit, which means parsing a transcript that may lag. A `/goal` or prompt-based Stop hook is softer and not deterministic. TaskCompleted fits better only when tasks are tracked with TaskCreate.
- In every case the hook delivers a deterministic *reminder* at the right moment. Whether the advisor is then called is still the model's decision. That is still strictly stronger than a static CLAUDE.md line, which needs the model to notice the moment itself.

### Gaps
- Unknown whether advisor (server-tool) calls appear in the session JSONL at `transcript_path` in a form a hook can detect. No doc found on this. It is needed for "was the advisor already consulted?" checks.
- No measured comparison of hook-injected reminders vs CLAUDE.md lines for advisor timing.

## 5. Research on rule-following in agent instructions: length, specificity, placement

### Takeaway
Shorter, concrete, non-conflicting rules in short files are followed more often. Emphasis (IMPORTANT, ALL CAPS) is now counter-productive per Anthropic. Placement matters: CLAUDE.md arrives as a user message. Anything needing system-prompt weight goes via `--append-system-prompt`. Rules that matter only at certain moments are better delivered at that moment (hooks, path-scoped rules, skills) than kept always-on.

### Cited Findings
- Write instructions "concrete enough to verify". Group them under headers and bullets. Keep files under 200 lines. Remove conflicts. Run `/doctor prompt-audit` to find outdated or conflicting lines. — [memory](https://code.claude.com/docs/en/memory)
- "If Claude keeps ignoring a line that is in CLAUDE.md, adding IMPORTANT probably won't fix it. Either the file has grown long enough that the line gets lost, or the line is a rule that can't have exceptions, in which case it belongs in a hook." — [best practices](https://code.claude.com/docs/en/best-practices)
- Anti-pattern table: adding emphasis "mostly makes Claude over-apply the rule". Telling Claude to "keep going ... don't be lazy" is "more likely to cause over-work than fix a stall". — [best practices](https://code.claude.com/docs/en/best-practices)
- "For instructions you want at the system prompt level, use `--append-system-prompt`." — [memory](https://code.claude.com/docs/en/memory)
- Check whether your instruction "competes with guidance Claude Code adds on its own." That advice is aimed at git instructions. — [memory](https://code.claude.com/docs/en/memory)
- The advisor docs report that adding a timing checkpoint caused over-calling (the Opus checkpoint result) and that nudging early calls cost 3 to 4 pp. — [advisor tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/advisor-tool)
- IFScale: earlier instructions get more weight, and accuracy drops as instruction count rises. — [arXiv 2507.11538](https://arxiv.org/abs/2507.11538) (2025; keyword-list task)

### Inferences
- The memory page's "competes with guidance Claude Code adds on its own" principle plausibly also covers duplicated advisor guidance.

Recommended shape, if the user keeps a rule at all:
- **Fix trigger 1's wording** to "before presenting a plan or committing to an approach."
- **Drop the parts that restate the built-in prompt**, or reword the rule as a single sharpening such as "an identical tool error twice in a row counts as stuck: consult the advisor before the third attempt." Repeating the built-in guidance adds tokens and, on Opus, possible over-calling, with no evidence of benefit.
- **Move the enforceable trigger to a hook:** a PostToolUseFailure counter for trigger 2, and optionally a PreToolUse(ExitPlanMode) reminder for trigger 1.
- **Pair "before done" with a real check** (tests, a deterministic command Stop hook) rather than relying on the advisor as the verifier. This follows Kamoi et al. and Anthropic's harness findings.
- **If the main model is Haiku,** an explicit timing nudge has the best evidence of helping (+7 to 7.5 pp). On Sonnet or Opus, prefer leaving timing to the built-in prompt.

### Gaps
- No controlled study found on CLAUDE.md placement (top vs bottom; user-level vs project-level) for current Claude models.
- No evidence found on whether a CLAUDE.md rule that duplicates a system-prompt block increases or decreases adherence. Anthropic says only that conflicting guidance makes Claude "pick one arbitrarily".
