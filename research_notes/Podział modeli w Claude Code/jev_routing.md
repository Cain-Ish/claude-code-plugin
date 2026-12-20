# JEV and jev-router for "fast deterministic forks" in Claude Code (tool choice, path choice, retries)

Research date: 2026-12-13. Tags: **[doc]** = official Claude Code docs or the project README (documented behaviour); **[vendor claim]** = TypeSafe/Pulumi numbers or marketing; **[3rd-party]** = independent articles or search snippets. Sources older than ~2 months are flagged.

**Naming trap. There are three different "jev routers". Keep them apart:**
1. `@ediri/jev-router` (GitHub `dirien/jev-router`, by Engin Diri, featured in the Pulumi post) is a local HTTP proxy that Claude Code reaches through `ANTHROPIC_BASE_URL`. It asks Jev once per human message. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/), [README](https://github.com/dirien/jev-router)
2. `jev-model-router` (a community mod in `davila7/claude-code-templates`) is a Claude Code *mod* (function hooks) that routes on `turn.step` and `agent.spawn`, so per request or per subagent. The horadecodar "conflict with hooks" article is about this mod, **not** about the proxy. — [horadecodar](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)
3. `typesafe/jev-router` is a hosted "model router" model ID on OpenRouter that returns an ordinary chat completion. — [3rd-party, search snippet: writingmate / OpenRouter docs](https://writingmate.ai/models/typesafe/jev-router)

---

## 1. What JEV is, and what jev-router does

### Takeaway
Jev is TypeSafe AI's non-generative "System One" classifier. It answers typed questions (Choice / Score / Noul / Box) with calibrated probabilities, cheaply and fast (vendor claim). jev-router is an Apache-2.0 local proxy (v1.6.0, about 20 stars). It rewrites only the `model` field of each Claude Code request according to a Jev tier decision made **once per human message**. The tier only ratchets upward within a session.

### Cited Findings
**JEV (the model)**
- **[doc]** "TypeSafe's flagship model and the first System One model", which "evaluates typed questions against a state and returns structured results directly", with no text generation. Question types: **Choice** (returns `choice`, `probabilities`, `confidence`), **Score** (rubric), **Noul** (truth value 0 to 1), **Box** (image localisation). Questions run in parallel, so adding more "barely changes the response time". — [TypeSafe docs](https://docs.typesafe.ai)
- **[doc]** The TypeSafe docs landing page gives no latency figures, accuracy metrics, determinism or temperature statement, pricing, signup terms or data-retention terms. — [TypeSafe docs](https://docs.typesafe.ai)
- **[vendor claim]** 70–500 ms per pass, according to TypeSafe's launch post as relayed by Pulumi. Trained with "reinforcement learning for calibrated decisions (RLCD)", so higher confidence should mean higher accuracy. The founder (Diogo Almeida) is described as a co-author of InstructGPT. — [Pulumi, 2026-09-28](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[vendor claim]** Price: $0.042 per million input tokens, output free. A routing call is "a few hundred tokens", about $0.00003. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/); same price in [horadecodar](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)
- **[3rd-party]** Access history: early access opened 2026-09-15, open to all on 2026-09-20, new direct signups **paused 2026-09-22** because of demand. Existing keys keep working. Jev is also sold through Vercel AI Gateway and OpenRouter (`jev-latest`, `jev-1.13`). Current (December) signup status was not found. — [horadecodar, 2026-10-01](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)

**jev-router (the proxy)**
- **[doc]** It is a pass-through proxy. `model` and credentials are replaced. Fields the target can't accept are dropped via `omit` (for Haiku 4.5: adaptive `thinking`, `output_config.effort`, `context_management`). `max_tokens` is capped (Haiku 128k down to 64k). The 1M-context beta is dropped for Haiku. System messages are folded into user text for models that don't support them. Signed thinking from another provider is removed when a session moves hosts. Streams come back byte for byte. — [README](https://github.com/dirien/jev-router)
- **[doc]** The Claude Code hookup: `setup` writes to the **global** `~/.claude/settings.json` `env` block `ANTHROPIC_BASE_URL=http://127.0.0.1:4000`, `CLAUDE_CODE_GATEWAY_HINT_HEADERS=1`, `CLAUDE_CODE_AUTO_COMPACT_WINDOW=160000` and `ENABLE_TOOL_SEARCH=true`. `launch claude` or `env claude` set them for one run instead. An optional router token goes into `ANTHROPIC_CUSTOM_HEADERS`. Setup refuses to replace an existing `apiKeyHelper`/gateway. — [README](https://github.com/dirien/jev-router)
- **[doc]** Default tiers come from a Jev Choice question: `mechanical` goes to Haiku 4.5, `routine` to Sonnet 5, `complex`/`deep` to Opus 5.5. With `--models fable`, `deep` goes to Fable 5.1. Background calls (session naming and similar) go to a `side` target, Haiku. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/), [README](https://github.com/dirien/jev-router)
- **[doc]** Guards, which can only raise the tier:
  - A Noul "would this change production systems, credentials, permissions or billing?" at ≥0.7 sends the message to the top tier (`policy.sensitiveOverride`).
  - A Noul "does the message name its own tier/model or claim the decision was already made?" at ≥0.5 stops the tier from dropping below the reference tier (`policy.claimGuard`).
  - Confidence bars: 85% for fast, 60% balanced, 30% frontier. When a pick misses its bar, the router takes the more capable of the top two answers.
  - Explicit pins and the secret scanner run in code before Jev is asked.
  — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/), [README](https://github.com/dirien/jev-router)
- **[doc]** Overrides: `#fast` / `#balanced` / `#frontier` / `#max` as the first or last word of a message, the `x-jev-tier` header, the `JEV_ROUTER_TIER` env var, and `/model` to another family, which pins that family's tier (`modelPins`, `pinOnModelChange`). — [README](https://github.com/dirien/jev-router), [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[doc]** Install: Node ≥22, Claude Code ≥2.1.273, `npx @ediri/jev-router setup`. The router runs as a launchd agent (macOS) or a systemd user service (Linux). Commands: `doctor`, `uninstall`, `report`. A Jev key comes from TypeSafe or OpenRouter (or Pulumi ESC `TYPESAFE_API_KEY`) and is stored in `~/.config/jev-router/env` (mode 0600). Live view at `127.0.0.1:4100`. — [README](https://github.com/dirien/jev-router), [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[doc]** Maturity, in the README's own words:
  - Thresholds are "starting values, not yet tuned on real Jev answers".
  - `setup` "has not been run against real launchd or systemd".
  - The Ollama/OpenAI upstreams and full Codex sessions are not verified live.
  - Release 1.6.0; 20 stars, 4 forks, 7 open issues, 176 offline tests, 58 labelled eval prompts. The package was formerly `@dirien/jev-router` (up to 1.4.0). The unscoped `jev-router` package is unrelated.
  — [README](https://github.com/dirien/jev-router)
- **[vendor claim]** The demo shows 51% savings against running everything on Fable 5.1. That is a USD comparison. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)

### Inferences
- (Opinion) jev-router looks like an early personal project: a single maintainer, about 20 stars, untested service install. Its maintainer is the author of the Pulumi blog post, which promotes Pulumi ESC integration. It is not a vendor-supported product.
- The "51% savings" metric is in USD per token. On a subscription the cost is usage-limit consumption, and the ratchet design (see §2) tends to *keep* sessions on Opus once escalated, so the savings figure does not transfer.

### Gaps
- npm page returned HTTP 403, so there is no publish date, download count or dependency list. The 1.6.0 release date is unknown.
- TypeSafe's own launch post and its latency/accuracy evidence were not fetched. 70–500 ms is known only second-hand via Pulumi.
- Whether direct TypeSafe signups have reopened by December 2026 was not found.

---

## 2. Can it route per tool call / per retry? Is it deterministic?

### Takeaway
No. The jev-router proxy decides **once per human message**. Tool-loop steps, subagents, compaction, workflow calls and `count_tokens` inherit that message's tier (README list). Harness retries are not named, but by inference they also inherit it, since they are not new human messages. and within a session the tier never drops. It cannot pick tools, paths or retries at all: it only chooses which model answers. The Jev part is probabilistic (calibrated probabilities against thresholds). Only the pins, tags and secret scanner are deterministic code. The *mod* variant (`jev-model-router`) does route per request (`turn.step`) and per subagent spawn (`agent.spawn`), but still only chooses model or effort, not tool, path or retry.

### Cited Findings
- **[doc]** "Jev is asked once per new human message. Tool-loop steps, subagents, compaction, workflow calls and `count_tokens` use the session's existing tier." Within a session tiers only move up (`ratchet` mode). `sticky` mode decides once per session. — [README](https://github.com/dirien/jev-router)
- **[doc]** A new decision happens after 10 minutes idle (`idleResetMinutes`), after compaction, or after `/clear`. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[doc]** The only "retry" knob is `policy.maxProvisional`: retries *after Jev failures*. It is not a tool retry. When Jev can't decide, the session gets `defaultTier`. `policy.failClosed` controls whether unvetted sessions may use trusted targets. — [README](https://github.com/dirien/jev-router)
- **[vendor claim / secondary]** Jev outputs calibrated probabilities. The router compares them against confidence bars. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[3rd-party, relayed by Pulumi]** An independent evaluation found that one injected sentence claiming a ticket had already been reviewed moved Jev's label on **73.5%** of tickets. A calibration study found Jev well calibrated in-domain but **overconfident when labels reflect your own policy**. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/) (the original studies were not fetched)
- **[doc]** TypeSafe documents no determinism guarantee (same input, same output), temperature or sampling behaviour. — [TypeSafe docs](https://docs.typesafe.ai)
- **[3rd-party]** The mod `jev-model-router` hooks `agent.spawn` (`routeSubagentModel`) and `turn.step` (`routeMainEffort`, `routeMainModel`). Both `turn.step` options are opt-in because switching models mid-session invalidates the prompt cache. It fails open: errors, timeouts, low confidence and blocked downgrades leave the request unchanged. Thresholds are `minUpgradeConfidence` / `minDowngradeConfidence`. It has a `builtin` provider fallback that uses Claude Code's own classifier with no TypeSafe key. — [horadecodar, 2026-10-01](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)

### Inferences
- For "fast deterministic forks" (tool choice, path choice, retries), neither jev-router variant fits. They are *model-tier* selectors driven by a probabilistic classifier, and the proxy works at message granularity. The 73.5% prompt-injection sensitivity and the "overconfident on your own policy" finding argue against using Jev for any decision that must be reproducible or policy-exact.
- Because guards only ever raise the tier and the ratchet never lowers it, the proxy fails toward *more expensive* models. That is safe for quality but bad for subscription usage limits.

### Gaps
- No source measures how often the same prompt gets the same Jev tier across runs (empirical determinism).

---

## 3. Compatibility: Windows 11, advisor, /model pins, subscription OAuth, prompt caching, a pinned `claude-sonnet-5-5`

### Takeaway
- Windows is not supported by jev-router (macOS/Linux only).
- Subscription OAuth works through a bare `ANTHROPIC_BASE_URL` per Anthropic docs, provided the proxy forwards `Authorization` plus the OAuth `anthropic-beta` value (the README says it passes your login through). But a stray `ANTHROPIC_API_KEY` in the router's environment silently switches all traffic to per-token API billing.
- The proxy overwrites the `model` field, so a settings pin like `"model": "claude-sonnet-5-5"` is ignored on the wire. `/model` (through `modelPins`) pins a family's *tier*, and the default routine tier is Sonnet 5, so `/model sonnet` most likely still lands on Sonnet 5. Only editing the router's `surfaces.*.model` tier map yields Sonnet 5.5.
- Every tier change costs a prompt-cache rewrite.
- Advisor survival behind the router is undocumented.

### Cited Findings
**Windows**
- **[doc]** "Node.js 22 or newer, on macOS or Linux." Setup installs a launchd agent or a systemd user service. Windows is not listed. — [README](https://github.com/dirien/jev-router); the Pulumi post doesn't mention Windows either — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)

**Subscription (OAuth) vs API key**
- **[doc]** "Setting only that variable [`ANTHROPIC_BASE_URL`], without a gateway credential, doesn't replace the subscription … a saved claude.ai login remains the active credential, so its usage limits and billing apply. Gateways that pass this traffic on to Anthropic must forward `Authorization` and the OAuth capability in `anthropic-beta`." — [Claude Code docs: LLM gateways](https://code.claude.com/docs/en/llm-gateway)
- **[doc]** With a gateway credential variable or `apiKeyHelper` active, the subscription is not used. Traffic bills per token to the credential owner. — [Claude Code docs: LLM gateways](https://code.claude.com/docs/en/llm-gateway)
- **[doc]** Stripping the OAuth `anthropic-beta` value "fails those requests with `401`". — [Gateway compatibility guide](https://code.claude.com/docs/en/llm-gateway-protocol)
- **[doc]** jev-router: "Your Claude login. The router passes it through, so there's no Anthropic key to set." Login is forwarded only to targets marked `clientAuth` (Anthropic). **"If the router's environment has `ANTHROPIC_API_KEY`, that key is used for every Anthropic request instead."** — [README](https://github.com/dirien/jev-router)
- **[doc]** With a custom `ANTHROPIC_BASE_URL`, organisation policy is "not fetched", for example admin-disabled dynamic workflows can still run. — [Claude Code docs: LLM gateways](https://code.claude.com/docs/en/llm-gateway)
- **[doc]** Anthropic "doesn't endorse, maintain, or audit third-party gateway products, and doesn't support routing Claude Code to non-Claude models through any gateway." — [Claude Code docs: LLM gateways](https://code.claude.com/docs/en/llm-gateway)

**`/model` and a pinned `"model"` setting**
- **[doc]** Claude Code model precedence: `/model` > `--model` > `ANTHROPIC_MODEL` > `model` setting > `ANTHROPIC_DEFAULT_MODEL`. "`ANTHROPIC_BASE_URL` changes where requests are sent, not which model answers them." — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)
- **[doc]** The router replaces `model` on every request. Default tier targets are Haiku 4.5, Sonnet 5, Opus 5.5 and Fable 5.1. `/model` to another family pins that tier (`modelPins` / `pinOnModelChange`). — [README](https://github.com/dirien/jev-router), [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[doc]** The fetched model-config page names `claude-opus-5-5`, `claude-sonnet-5`, `claude-haiku-5-5` and `claude-fable-5-1/5-2`, and says the `sonnet` alias resolves to Sonnet 5.5 on the Anthropic API. It did **not** list `claude-sonnet-5-5` as a literal ID in the portion read. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)

**Advisor tool**
- **[doc]** The advisor is a server-side tool. If a gateway or upstream rejects the advisor tool entry as an unrecognised type, Claude Code retries once without it, and later requests omit it: "Requests to the same base URL. `/advisor` is unavailable" (v2.1.280+). — [Gateway compatibility guide](https://code.claude.com/docs/en/llm-gateway-protocol)
- **[3rd-party, search snippet of official docs]** The advisor requires the Anthropic API (or Claude Platform on AWS / Anthropic-managed Google Cloud) and is not available on Bedrock, Agent Platform or Foundry. Through `ANTHROPIC_BASE_URL`, availability depends on the gateway forwarding the request intact. Supported main models are reportedly Opus 4.6+, Sonnet 4.6+ and Haiku 4.5 (low confidence: this came from a translated-docs snippet). — [Claude Code docs: advisor (search result)](https://code.claude.com/docs/en/advisor)
- **[doc]** The jev-router README does not mention the advisor tool or `cache_control`. — [README](https://github.com/dirien/jev-router)
- **[doc]** `advisorModel` is subject to `availableModels`. A blocked advisor model disables the advisor for the session. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)

**Prompt caching**
- **[doc]** Prompt caching needs `cache_control` forwarded unchanged and block-form `system`/messages preserved. When it breaks, "No error: the conversation bills as uncached input on every turn". A gateway that rewrites bodies breaks beta header/body pairs. — [Gateway compatibility guide](https://code.claude.com/docs/en/llm-gateway-protocol)
- **[3rd-party]** "Prompt caches are per model and not shared", so a mid-conversation model switch rewrites the context for the new model. — [horadecodar](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)
- **[doc]** The router folds system messages into user text for non-supporting models and strips signed thinking on host moves. Both change the request prefix. — [README](https://github.com/dirien/jev-router)

**Hooks conflict (horadecodar), about the mod not the proxy**
- **[3rd-party]** The article says direct conflict with hooks, custom commands or CLAUDE.md is "low by design". Classic settings hooks keep running beside mod hooks. Real friction comes from: the mod silently doing nothing without `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS=1`; mod config living in user-scope `pluginConfigs` (it doesn't travel with a committed project `.claude/settings.json`); cache loss from main-loop switching; and the sibling `jev-skill-suggestion` mod rewriting skills to user-invocable-only. — [horadecodar, 2026-10-01](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)
- **[doc] — horadecodar is outdated here.** "If you set `CLAUDE_CODE_ENABLE_FUNCTION_HOOKS` during early access, remove it. Claude Code v2.1.287 and later ignores it." Mods are on by default from v2.1.287. — [Claude Code docs: mods overview](https://code.claude.com/docs/en/mods)

### Inferences
- **Pinned main model plus advisor vs jev-router:** the router defeats the purpose of a pinned `claude-sonnet-5-5` main model. Default tiers never select Sonnet 5.5 (they select Sonnet 5 / Opus 5.5 / Haiku 4.5). `/model` pins a tier, not an exact ID, so it most likely maps to Sonnet 5. The user would have to edit `surfaces.*.model`, and a permanent pin makes Jev routing moot anyway. The pin and the router are mutually exclusive in practice.
- The advisor probably survives on Anthropic-bound tiers, because the router forwards bodies and only `omit`s listed fields. That is unverified, though. If any routed target ever rejects the advisor tool type, Claude Code disables `/advisor` for the whole base URL for the rest of the process. Haiku 4.5 reportedly is a supported advisor main model, so which target, if any, would trigger this is unknown.
- On a subscription, ratchet-up routing typically means Haiku/Sonnet early, then Opus for the rest of the session after one escalation, with a cache rewrite at each switch. This can *increase* usage-limit consumption versus a stable pinned Sonnet.
- Because setup writes to the global `~/.claude/settings.json`, the router applies to every project unless the user uses `launch claude` per run.
- On Windows 11, running it would mean WSL or a manually started Node process. That is outside the README's supported paths, so not recommended.

### Gaps
- Whether `modelPins` can carry an exact model ID (e.g. `claude-sonnet-5-5`) rather than a tier is not documented.
- No test or report of the advisor tool through jev-router, or of what happens to `advisorModel` when the main tier is Haiku 4.5.
- No measurement of cache-hit rates under jev-router.
- Whether Anthropic's consumer terms treat forwarding a subscription OAuth token through a local third-party proxy as acceptable was not researched. The docs describe the mechanism as working, but say nothing about policy for personal proxies.

---

## 4. Privacy and security

### Takeaway
Per human message, up to about 4,000 characters of your latest message, plus up to two earlier human messages and the last assistant message, go to TypeSafe (falling back to OpenRouter). Tool output, file contents and the system prompt are never sent. The secret scanner is a regex list for credentials and does nothing for personal data. TypeSafe's retention period is not specified. For a project handling sensitive Polish audio transcripts, anything pasted into a prompt reaches one or two extra third parties.

### Cited Findings
- **[doc]** Sent to Jev: "The latest human message, with harness text removed, code blocks replaced by a one-line summary, secrets scrubbed, and cut to 4,000 characters". Also "Up to two earlier human messages, plus the last assistant message for short approvals", and buckets for session depth and recent tool use. "Never tool output, file contents or the system prompt." Jev's state goes to "the first channel that answers, TypeSafe then OpenRouter." — [README](https://github.com/dirien/jev-router)
- **[doc]** "TypeSafe says Jev is not trained on customer requests." The README advises checking each provider's retention terms. — [README](https://github.com/dirien/jev-router)
- **[3rd-party]** Neon's AI Gateway docs say Jev is hosted by TypeSafe AI under TypeSafe's terms, DPA and privacy policy, and that those documents give **no fixed retention period** for inputs or outputs. — [Neon AI Gateway data retention (search snippet)](https://neon.com/docs/ai-gateway/data-retention.md)
- **[doc]** The secret scanner is "Deterministic, not model-based". It covers private keys; tokens for Anthropic, OpenAI, OpenRouter, AWS, GitHub, GitLab, Slack, Stripe, Google and Pulumi; JWTs; credentials in URLs; and `password=` assignments. A hit keeps the session on the `trusted` target permanently. "A pattern list can't catch every secret, so don't paste credentials into prompts." — [README](https://github.com/dirien/jev-router)
- **[doc]** The router log contains no prompts or keys. The live view shows model and reason, not the prompt. — [Pulumi](https://www.pulumi.com/blog/route-every-claude-code-message-to-the-right-model-with-jev/)
- **[doc]** The proxy sees every full request (it is the `ANTHROPIC_BASE_URL` endpoint) and holds your forwarded OAuth login in transit. The Jev key lives in `~/.config/jev-router/env` (0600). — [README](https://github.com/dirien/jev-router)
- **[doc]** Mods (including the `jev-model-router` mod) "aren't sandboxed". They can read env vars and settings including API keys, see every prompt and tool call, rewrite prompts and tool calls, approve tool calls without asking, and spend your usage. — [Claude Code docs: mods overview](https://code.claude.com/docs/en/mods)
- **[3rd-party]** Security research cited by horadecodar found function-hook risks: `$.fs.read` is not limited to the project and accepts absolute paths; UI spoofing; capture of typed input. A trusted plugin's update loads new lifecycle hooks without per-hook re-authorisation. — [horadecodar](https://horadecodar.com.br/jev-claude-code-conflito-hooks/)

### Inferences
- For the Polish-transcripts project: transcript excerpts typed or pasted into a message would be sent to TypeSafe/OpenRouter. So would content read by a tool and then quoted or summarised in Claude's reply, because "the last assistant message for short approvals" is sent when the user answers briefly (e.g. "ok"). That is the realistic leak path.
- The README's "first channel that answers, TypeSafe then OpenRouter" does not settle whether the channels are tried in sequence or raced. A race would mean both providers see every routed message. Names, health data and other PII are not covered by the scanner. If the router is used at all, it should be excluded from that project (per-run `launch claude` rather than the global settings `env`).
- Trust surface added: one npm package from a single maintainer, running as a persistent service that sees all Claude Code traffic, plus TypeSafe, plus possibly OpenRouter.

### Gaps
- TypeSafe's privacy policy / DPA were not fetched directly. Retention and hosting region are unknown.
- Whether OpenRouter fallback requests are logged under OpenRouter's own retention settings for the user's key was not checked.

---

## 5. Native Claude Code mechanisms for deterministic forks

### Takeaway
Claude Code already provides **deterministic, code-driven** forks without a third-party classifier:
- **Mods** (on by default since v2.1.287) can, in your own JS/TS:
  - send any single request to a different model (`turn.step` → `next({...e, model})`);
  - rewrite, answer, deny or **retry** a tool call (`tool.call`, calling `next(e)` again on `isError`);
  - decide permissions at runtime (`tool.check`).
- **Settings hooks:** PreToolUse can rewrite tool input (`updatedInput`, e.g. a path or command) and allow, deny or ask. PostToolUseFailure can only add context: there is no retry there.
- **Subagent model pins** give fixed per-role models.
- `fallbackModel` and `switchModelsOnFlag` are narrow failure handlers, not routers.

### Cited Findings
**Mods (function hooks)**
- **[doc]** `turn.step` fires when "Claude Code is about to send one request to the model. A turn with tool calls has several." A hook can "send it to a different model with `next({ ...e, model })`, or answer without calling the model". `e.agentId` is set for subagent requests. `result.usage` reports cache read/write tokens per request. — [Claude Code docs: mod events](https://code.claude.com/docs/en/plugins/mods/events)
- **[doc]** `result.serverToolUses` exposes server-run tools such as advisor calls. No `tool.call`/`tool.check` fires for them (v2.1.290+). — [Claude Code docs: mod events](https://code.claude.com/docs/en/plugins/mods/events)
- **[doc]** `tool.call` can do any of these:
  - **Change the call:** "pass changed arguments to `next`".
  - **Retry the call:** "call `next(e)` again. A hook that sees `isError` on the first result can run the tool a second time and return that result."
  - **Answer it** without running the tool (`{ result }`).
  - **Deny it** (`{ deny }`).
  It fires for subagent and MCP tool calls too. — [Claude Code docs: mod events](https://code.claude.com/docs/en/plugins/mods/events)
- **[doc]** `tool.check` makes the allow/ask/deny decision at runtime (e.g. based on the git branch). It fires after PreToolUse hooks and before the permission prompt or auto-mode classifier. — [Claude Code docs: mod events](https://code.claude.com/docs/en/plugins/mods/events)
- **[doc]** Hooks fail open by default: a thrown or timed-out hook is skipped. Add `.catch` to fail closed. Managed PreToolUse hooks run before mods. Other settings PreToolUse hooks run after the last mod calls `next`. — [Claude Code docs: mod events](https://code.claude.com/docs/en/plugins/mods/events)
- **[doc]** Mods are on by default from v2.1.287 (terminal) / v2.1.286 (Desktop). They run in the CLI, the Desktop Code tab and VS Code, but not in Desktop WSL sessions. `disableAllHooks` or `--safe-mode` turn installed mods off. — [Claude Code docs: mods overview](https://code.claude.com/docs/en/mods)

**Settings hooks**
- **[doc]** PreToolUse `permissionDecision`:
  - `allow` skips the prompt; `deny` blocks; `ask` prompts; `defer` ends the turn (only with `-p`).
  - When hooks disagree, precedence is deny > defer > ask > allow. Deny/ask rules are still evaluated.
  - `updatedInput` "replaces the entire input object", so a hook can rewrite a path or command. Permission rules run against the returned input.
  - In auto mode, `updatedInput` without a decision can get the call denied.
  — [Claude Code docs: hooks](https://code.claude.com/docs/en/hooks)
- **[doc]** PostToolUse can replace what Claude sees (`updatedToolOutput`) but cannot undo the call. PostToolUseFailure receives `error`, `is_interrupt`, `tool_input`, and documents only `additionalContext`. "The page doesn't describe a retry mechanism here." `PermissionDenied` (auto mode) can return `retry: true`. — [Claude Code docs: hooks](https://code.claude.com/docs/en/hooks)
- **[doc]** Stop hook exit 2 forces Claude to continue. UserPromptSubmit exit 2 blocks the prompt. PermissionRequest returns `behavior` allow/deny plus `updatedInput`/`updatedPermissions`. Hook types are command, http, mcp_tool, prompt (an LLM evaluator), and agent (experimental). Matchers are exact, `|` lists, or unanchored JS regex. — [Claude Code docs: hooks](https://code.claude.com/docs/en/hooks)
- **[doc]** "No hook output selects a different model or subagent." `PreModelSwitch` can block a model switch and `PostModelSwitch` observes one. — [Claude Code docs: hooks](https://code.claude.com/docs/en/hooks)

**Model controls**
- **[doc]** Subagent model sources: the `model` field in the subagent's frontmatter, the Agent tool's `model` parameter, teammate models, and `CLAUDE_CODE_SUBAGENT_MODEL`. Subagents otherwise inherit the main model, including `/model` switches. Per-agent `effort` is supported. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)
- **[doc]** `fallbackModel` / `--fallback-model`: up to 3 models, used only for availability failures (overloaded, unavailable, non-retryable server errors), for the current turn only. Auth, billing, rate-limit, request-size and transport errors don't trigger it. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)
- **[doc]** `switchModelsOnFlag` covers only requests flagged by a safety classifier (mostly cyber/bio). It switches to the fallback model or asks. Subagents fail instead of asking. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)
- **[doc]** `opusplan` uses Opus in plan mode and Sonnet in execution, a deterministic phase-based switch. — [Claude Code docs: model config](https://code.claude.com/docs/en/model-config)
- **[doc]** Gateway-level automatic retries: Claude Code itself retries once on specific 400s (thinking type, system role, cache marker, thinking signature, advisor type, effort, context_management). These are harness compatibility retries, not user-controllable. — [Gateway compatibility guide](https://code.claude.com/docs/en/llm-gateway-protocol)

### Inferences
- Mapping to the user's three forks:
  - **Tool choice:** PreToolUse/`tool.check` deny (with a reason telling Claude which tool to use instead), plus permission rules. These are deterministic, but they steer by refusal; nothing forces a specific tool call.
  - **Path choice:** PreToolUse `updatedInput`, or `tool.call` `next({...e, file_path})`, rewrites paths deterministically.
  - **Retries:** a mod `tool.call` hook can retry deterministically on `isError`. Settings hooks cannot; PostToolUseFailure only adds context, so the model decides whether to retry.
  - **Model per step:** a `turn.step` mod with your own rules (e.g. by `e.agentId`, tool-use count, token usage) is the deterministic, local, private equivalent of what Jev does probabilistically. It routes per request rather than per message and sends no data to a third party. The mods page lists the CLI, the Desktop Code tab and VS Code, but native Windows support is not explicitly stated, so it is unverified there. Each model switch costs a prompt-cache rewrite, so per-subagent pins are cheaper than per-step switching in the main loop.
- A `turn.step` model swap in a mod keeps the same Claude Code connection. No base-URL change is needed, so advisor availability and subscription auth are not affected the way a proxy can affect them (inference, not tested).
- Mods run unsandboxed with full user permissions. Write your own rather than installing third-party ones for this.

### Gaps
- Not verified: whether a `turn.step` model swap to a model the advisor doesn't support disables the advisor for the session.
- The mods `reference` page (exact `agent.spawn` event fields, time limits) was not fetched.

---

## 6. Other community model routers (comparison)

### Takeaway
claude-code-router (musistudio, about 36–38k stars) is the best-known alternative. It is a localhost proxy whose main purpose is to run Claude Code on **non-Claude** models (OpenAI/Gemini-compatible APIs), which Anthropic explicitly doesn't support. Reports on its 2026 maintenance status conflict.

### Cited Findings
- **[3rd-party]** A localhost proxy that swaps Claude Code's backend model for any OpenAI- or Gemini-compatible API. Install with `npm i -g @musistudio/claude-code-router`, launch with `ccr code`. — [GitHub](https://github.com/musistudio/claude-code-router), [morphllm guide](https://www.morphllm.com/claude-code-router)
- **[3rd-party, conflicting]** x-cmd.com calls it end-of-life: last commit 2026-01-06, "with Claude Code 2.x, ccr no longer works". EveryDev.ai lists a Windows packaging fix (2026-07-28) and an MIT relicense (2026-06-28). Star History shows 37.9k stars in October 2026. — [x-cmd](https://x-cmd.com/install/claude-code-router/), [EveryDev](https://www.everydev.ai/developers/musistudio), [Star History](https://www.star-history.com/musistudio/claude-code-router)
- **[doc]** Anthropic "doesn't support routing Claude Code to non-Claude models through any gateway." — [Claude Code docs: LLM gateways](https://code.claude.com/docs/en/llm-gateway)
- **[3rd-party]** Other Jev-based projects seen: `yusukebe/hono-jev-router` (a semantic HTTP router for Hono, not a Claude Code tool) and `thinkany-ai/autojev` ("model router for AI agents"). — [search results](https://aiskill.market/skills/hono-jev-router-yusukebe)

### Inferences
- Every proxy router, CCR or jev-router, carries the same structural costs: a base-URL change, traffic visible to a third party, possible feature loss (advisor, betas, caching) whenever it rewrites bodies, and per-message granularity at best. None offers tool, path or retry control. That lives only in hooks and mods.

### Gaps
- CCR's current routing rules (scenario-based routing such as background/think/long-context) and its Windows status in December 2026 were not verified from primary sources.
- No head-to-head comparison of routers on Claude-only setups was found.
