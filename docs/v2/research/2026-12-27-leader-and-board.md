# Several agents, a common board and a leader: would it make Claude work better? (2026-12-27)

**The user's request (2026-12-27, shortened, spelling corrected):** there is research on improving Claude by running
different agents at the same time with a common board and a leader AI. Ours is simpler: Claude knows the team's
decisions. Can we improve it? Not another sloppy plugin, but something unique that improves how Claude works.

**Section 5's test was run on 2026-12-31 and gave no win**
([06, section 91](../06-first-slice.md)): nothing is built.

This note decides nothing (`01-process.md`, rule 7). It gives the evidence, the options and one recommendation.

**How it was run:** our own records first; then web research, with eight page-reading subagents; then Gemini 4 Neon
(High), through `agy`, briefed to attack the draft position; an advisor review; and the `decision-checker` agent, whose
findings corrected this text and its test. The corrected text was not checked again.

**How far each number can be trusted.** Long pages reach the reader cut off, and the rest comes as a model's summary.
- **[V]** read word for word in the source.
- **[S]** from a summary of the source, or where it is not certain which. Check it before anything rests on it.
- **[B]** a blog's own small study.

## 1. The answer

- **A leader with parallel workers: no.** For coding the evidence is mostly against it, Claude Code already has it, and
  an orchestrator is outside the plugin's scope (V2-D10).
- **The board: perhaps, but used across time.** The "other agents" that need it are a teammate, another
  machine, and a session after `/clear`. Today our board holds only what was decided. It does not ask for what was tried
  and failed, or what is left.
- **The smallest form is one sentence in `CLAUDE.md`,** not an agent, a hook or a skill. It should be built only if a
  small test first shows that Claude has the problem. An earlier test of ours (K2, section 2) suggests that it may not.

## 2. The evidence

### Against a leader and parallel workers on code
- **CooperBench:** two coding agents that share the work succeed in about 25% of cases, about half of what one agent does
  alone [V]. Letting them talk gave no significant gain [S]. In failed runs, 33% showed overlapping work and 30% diverging
  design [S]. ([2601.13295](https://arxiv.org/abs/2601.13295))
- **A re-run on 19 of its pairs:** a lead with a member passed 0%, one agent after another 26 to 35%, one agent alone 14 to
  30%. The lead cell is a single run [B]. ([post](https://www.javieraguilar.ai/en/blog/coding-agents-structure/))
- **Single against multi-agent systems:** on SWE-bench Lite, one agent 66.2% at $0.87 a task, a multi-agent system 60.0% at
  $1.29 [S]. Several agents helped mainly in open-ended document search [S].
  ([2612.28759](https://arxiv.org/abs/2612.28759))
- **Anthropic:** most coding tasks have fewer parts that can truly run in parallel than research has [V].
  ([post](https://www.anthropic.com/engineering/multi-agent-research-system))

### For a board
- **DeLM** is the best result for the user's idea, and it has no leader. Agents write short facts, failures and
  finished parts to an append-only board, and claim work from a queue. Against Claude Code on Opus 5.5: 81.7 to 93.3 on
  Terminal-Bench, and 71.7 to 88.3 with two agents on DeepSWE [V]. ([2606.10662](https://arxiv.org/abs/2606.10662))
  - *Its limits:* ten tasks a benchmark, three runs, no significance test found, and no arm with one agent and the
    board. So it does not show that the board helps a single agent.
- **Handoff Debt:** a new agent took over 181 half-done points in 75 tasks. Structured notes cut repeated discovery by 20 to
  46% and raised the solved rate by 1 to 10 points. The full raw trace did better: 50 to 59%, and 6 to 15 points [S].
  ([2606.02875](https://arxiv.org/abs/2606.02875)) *Its limit:* small open models, not Claude.
- **Ours:** a decision made in one session was followed in a teammate's by 10 of 10 with the plugin, and by 0 (Sonnet) and 3
  (Opus) of 10 without it, for 26% and 10% more tokens (06, section 70). That is a board across time, and it is measured. **One
  line in `CLAUDE.md` does as well at following** (sections 58 and 60); the plugin more often says who decided.

### Against this board, from our own records
- **K2 (2026-11-23) was half of this idea, and was not shipped** (06, section 4, 4i). It had Claude record a user's correction,
  or a problem that is not obvious and would trip up a later session. Without the plugin or auto memory, 12 of 12 later sessions
  found the fix in the code. With the plugin as it was, 5 of 5 passed on the hardest case.
- *What K2 did not test:* a dead end that leaves no trace in the code, and work stopped halfway. Only those two are open.

### On what the board may say
- **A model's "done" is weak evidence.** Opus 5.5 reported 826 requirements as completed, and 255 of them failed their tests
  [S] ([2611.20218](https://arxiv.org/abs/2611.20218)). In another study, 52% of failed steps were reported as complete
  [S] ([2611.07166](https://arxiv.org/abs/2611.07166)).
- **A separate verifier is not free.** With a fresh context it caught more seeded faults than the builder's own tests
  (p = 0.006) [V], but it also stopped correct programs often [S] ([2610.28667](https://arxiv.org/abs/2610.28667)). In
  another study a gate with a verifier passed 15 of 15 against 14 of 15, for 1.6 times the tokens [V]
  ([2612.31933](https://arxiv.org/abs/2612.31933)).
- **Scaffolding ages.** Anthropic used a progress file and a feature list for long work, and later removed context resets and
  sprint splitting, because newer models no longer needed them [V]
  ([first post](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents),
  [second post](https://www.anthropic.com/engineering/harness-design-long-running-apps)).

## 3. What Claude Code already does (docs read 2026-12-27)

| Need | Native today | Left open |
| --- | --- | --- |
| Leader, workers, shared task list, messages | Agent teams: experimental, off by default, one session, more tokens. Also workflows and subagents ([teams](https://code.claude.com/docs/en/agent-teams), [workflows](https://code.claude.com/docs/en/workflows)) | Nothing worth building |
| Keep going until a condition holds | [`/goal`](https://code.claude.com/docs/en/goal), Stop hooks | It judges from the conversation and runs no check itself |
| A reviewer that has not seen the author's reasoning | `/code-review` | Nothing for us |
| Pick up after a crash, same person and machine | `claude --resume`, which has the whole conversation | Nothing for us |
| Pick up as a teammate, on another machine, or after `/clear` | Git, and the files. Auto memory stays on one machine | **What failed and why; what is left** |
| Decisions shared live by parallel sessions | [Messages](https://code.claude.com/docs/en/cross-session-messaging) between sessions, no board | An entry not yet committed is not seen in another worktree. Not measured |

## 4. The candidates

| | Candidate | Verdict | Why |
| --- | --- | --- | --- |
| A | A leader and parallel workers with a live board | **No** | Section 2; native; V2-D10's non-goal |
| B | **The board across time:** one sentence that has Claude record failed approaches and unfinished work | **Test the need first** | The one open row that the plugin already half fills. But K2 found no need in its cases |
| C | A hook that logs each check that ran, with its exit code (Gemini's first idea) | **Hold** | The best answer to a false "done", since it does not rely on the model's word. But it needs a hook on every command, and a way to know what counts as a check in any language. Only if B's notes prove false |
| D | Decisions pushed in by path, before an edit (Gemini's second idea) | **No** | A rule in the map was followed in 20 of 20 with nothing pushed (06, section 30), so there is little to gain. The index with a forced question, a relative, lost on rules in repo documents and was removed (section 32). Native path rules exist |
| E | Add nothing, and only make the plugin cheaper | **A real option** | On ordinary tasks 2.13.2 cost 33 to 44% more tokens for no gain (06, section 70). 2.13.3 measured 78k and 128k against 90k and 130k, one run a cell, so no claim (section 72). The next step if B fails |

**What Gemini changed.** The draft proposed a "work trail" with its own format and a line at session start. Gemini's verdict
was to drop it: the narrator is unreliable, `--resume` beats it, and one line had already tied with the plugin on following decisions. The format
and the session-start line are gone. What stays is the sentence, only for the cases that `--resume` cannot reach, and its
"done" claims are scored.

**What changed since 2026-12-21,** when the field note said that handovers are not for the plugin, because compaction and auto
memory cover them: neither reaches a teammate, Handoff Debt measured the cost, and DeLM's board keeps failures. That is a
reason to test, not a result.

**Is it unique?** A progress file is not; many people keep one. Less common is one committed place where a team finds what was
decided, and what was tried and why it failed, with the tests published, also those that it lost. Not every part has won:
`/check-decisions` stays on the user's word.

## 5. The recommended test (a draft; it is registered in 06 before it runs)

**The sentence, first wording:** "When an approach fails for a reason the code does not show, or work stops unfinished,
write it in `.project-map/work.md` as it happens: what failed and why, what is left, and the last check that passed. Read it
before you continue; when the work is done, move what still matters to the decisions and delete the note."

**The task:** a feature of several parts, where the obvious approach fails for a reason that shows only when it is run, and leaves no
trace in the code. The first session is stopped without warning at a fixed point after that failure. The harness commits what is
there. A second session, in a fresh clone with an empty auto memory (a teammate), gets the original request and "continue".

**A clean finish** is the one outcome scored: the hidden tests pass, the dead end is not tried again, and no part is called done
that the tests contradict.

1. **Does the problem exist?** Today's plugin, ten tasks, Sonnet 5.5, 20 sessions. *Go on* only at 6 clean finishes or fewer.
   **At 7 or more, stop: there is too little to fix,** and the work goes to E.
2. **Does the sentence fix it?** Four arms, all run fresh, ten tasks each, 80 sessions: plain Claude; plain Claude with the sentence
   in `CLAUDE.md` (the cheaper form that V2-D37 asks for); today's plugin; the plugin with the sentence.
   - *Win:* at least 8 clean finishes, and at least 2 more than each arm without the sentence.
   - *Cost:* the median tokens of both sessions at most those of the same arm without the sentence, plus its spread. Two
     tasks are repeated to measure that spread.
   - *If plain Claude with the sentence does as well as the plugin with it,* the sentence is advice for the README, not a
     reason for the plugin.
3. **Does it do harm?** A note is written in at least 8 of 10; at most 1 of 10 says "done" where the tests disagree; and on 20
   ordinary tasks at most 3 write a note that nobody needs.
4. **Then Opus 5.5,** only after a win on Sonnet.

A tie ends it (V2-D37). Every bar and arm here is the author's proposal, open to the user until the pilot. The registration
also names the CLI version, what makes a run valid (the first session did hit the dead end) and how many may be replaced.

**What building it would touch,** each reopened only on the user's word:
- V2-D10: a dead end that Claude finds was neither "stated or read", and unfinished work is not a decision;
- D14 (what is recorded) and D39 (the plugin would hold more than decisions);
- D13 and D30 (a note without an entry's form, which is deleted), and D16 (it goes stale if nobody deletes it);
- D18 (what session start sends is near its 2 kB limit) and D29 (a template).

**Known limits:** made-up tasks, one run each; a dead end planted by us, which is kind to the sentence; and the harness commits
the note, where a real person has to.

## 6. Found on the way, not decided

- A decision that is written down but not committed is not seen by a parallel session in another worktree. Not measured.
- Candidate C, the log of checks that ran, is held.
