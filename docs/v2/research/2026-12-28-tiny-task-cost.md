# What a tiny task costs, and how others get rules to an agent

2026-12-28. The user: "reduce it first. Make a research and check other pioneers of Ai engineers", meaning people such as Andrej Karpathy and Lauren Tan.
**Status: a pilot, no bar set beforehand. Section 84 of [06-first-slice.md](../06-first-slice.md) then tested and built it, with long sessions, real decisions and the lines in `CLAUDE.md`, which this note calls not run or not known; its figures replace those here.**

## Where the tokens go
Each request sends the whole context again, about 21k tokens in the test shop. Plain Claude does a tiny task on Sonnet in two requests (write, answer).
The build of section 82 takes four: it reads the topic file on code, then a source file, then writes. So the cost is steps. In two requests, 10% is about
2k tokens a request for all that the plugin adds. No design with even one extra step can meet it there.

## What others say
"Measured" is what the source itself measured. None of them measured our choice: rules always in view against one more step to look them up.

| Who | What they do or found | Evidence |
| --- | --- | --- |
| [Lauren Tan, pstack](https://github.com/cursor/plugins/tree/main/pstack) | An index of one-line principles in view, the full text opened only when needed. A repeated instruction becomes a lint, test or script. The [no-prose skill](https://github.com/cursor/plugins/blob/main/pstack/skills/no-prose/SKILL.md) tests repo text with three arms, blind grading and a rule for pruning set before the run | a method, no results published |
| [Andrej Karpathy, LLM wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) | An index file with a line a page, read first; enough for about a hundred sources, search beyond that | experience |
| [Thariq, Claude Code team](https://claude.dev/blog/lessons-from-building-claude-code-prompt-caching-is-everything/) | What is stable goes first and never changes in a session, since the cache matches from the start | first-hand, no figures for this |
| [Mario Zechner, pi](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/) | System prompt and tools under 1,000 tokens; the project's file is always in view | own benchmark, not a test of prompt size |
| Boris Cherny, by a [fan site](https://howborisusesclaudecode.com/) | A short `CLAUDE.md`, a rule added after a mistake, cut without mercy | experience, second-hand |
| [HumanLayer](https://www.humanlayer.dev/blog/writing-a-good-claude-md) | A model follows some 150 to 200 instructions; keep the file short and point to the rest | quotes a paper not read here |
| [Vercel](https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals) | An 8 KB index always in view passed 100%, a skill that has to be opened 53 to 79% | measured, on passing only; no tokens, no sample size |
| [ETH Zurich](https://arxiv.org/abs/2602.11988) | Context files add 20% or more to the cost, because agents do what they say: more tests, more searching. Overviews save no steps | measured, 138 and 300 tasks, four agents |
| [Cursor](https://cursor.com/blog/dynamic-context-discovery) | What is seldom needed is loaded on demand: 47% fewer tokens in runs that used such a tool | measured, no sample size |

Gemini (through agy) gave the same picture on its own. A summary of a page on intent retrieval was not checked: the page refuses automated reading.

## What the pilot tried
- **Rank the decisions by the words of the prompt** ([rank.mjs](https://github.com/Cain-Ish/claude-code-plugin/blob/probes-archive-2.14/docs/v2/probes/V2-D37-tiny/rank.mjs), no model). For 2 of 10 tasks the right decision shares no word with the
  request, and for 2 more it comes 11th and 17th. V2-D22 found the same in October. Dropped.
- **Send every decision in force, one line each, under who made it.** In the test map 134 entries take 32,000 characters, but their rules only 6,700. With the
  ended ones left out, the text is about 7,000 characters. Claude Code shows a hook's text in full up to 10,000. No file has to be opened. This is one step past the
  index of Tan, Karpathy and Vercel: the line is the rule itself, so there is nothing left to open.

| Sonnet 5.5; Opus 5.5 | Plain Claude | Section 82's build | Every rule, first wording | **Every rule, second wording** |
| --- | --- | --- | --- | --- |
| Four tiny tasks, mean tokens | 45k; 100k | 92k; 111k | 70k; not run | **60k; 102k** |
| against plain Claude | | +103%; +11% | +55%; not run | **+32%; +2%** |
| the same in dollars | | +58%; +19% | +46%; not run | **+41%; +8%** |
| Ten tasks with a decision: followed and credited | 0; 0 | 10; 10 | 10; not run | **10; 10** |
| tokens against plain Claude | | +6%; +17% | +5%; not run | **+10%; +3%** |

12 runs an arm on the tiny tasks, where single Opus runs go from 47k to 132k; 10 on the others, whose plain Claude and section 82 rows come from that section's batch.
A third wording, with a change to `CLAUDE.md` too, gained nothing more (+37%).

## What it means
- **On tiny tasks the look-ups are gone,** and where a decision applies it is followed as well as before. There Sonnet still opened the folder in some runs, and
  used 4% more tokens than section 82's build. What is left on tiny tasks on Sonnet is about 2.9k tokens a request, and in half the runs a look at the
  source folder, which plain Claude makes in 2 of 12.
- **10% on a tiny task on Sonnet is out of reach** with 134 decisions in view: with no extra step at all it is 14%. Dollars fall less than tokens, since new text
  costs more the first time it is sent.
- **It fits few real repos so far.** The test map's rules are short, about 50 characters. Real ones are longer. The candidate's text on three real maps: 3,400 characters for
  18 decisions, which fits; 9,800 for this repo's 42, just too many; 30,000 for a field repo's 128, far too many. So about 40 decisions as people write them.
  A larger map keeps section 82's list, and gains nothing. *Corrected the same day, before the build:* the pilot's lines left out headings and the remarks on sources, and one real
  decision then read as its opposite, since only the remark said which question it answered. With both kept, the 18 decisions take 5,400 characters,
  so about 30 fit.
- **A fault found on this repo's own map:** an expired decision was listed as in force, since its status line does not end in "nothing". And a long `source` line is cut in
  the middle. Both have to be fixed in a build.

## What it touches
`list-at-session-start` ("nothing else of the map is sent"), and with it V2-D22; V2-D18's 2 KB for session start, also in the README. The cheaper form that
`keep-or-kill` asks for is the same lines in `CLAUDE.md`, with no hook, which is what most sources above do; it was not run.

## The guidelines this repo takes from it
On the user's word of the same day, these are entries in [guidelines.md](../../../.project-map/guidelines.md), which also says how strong the evidence for each is.
- Count requests before text: what the plugin costs is mostly the steps it causes, since each request sends the whole context again.
- Where it all fits, what has to be followed stands in view as one short line that holds the rule itself; the rest is opened only when it is needed.
- A decision that is shortened keeps its heading and the remark on its source: without them a short answer can read as its opposite.
- Do not let a script pick decisions by the words of the request: in 2 of 10 tasks the right one shares none with it.
- What is stable is sent first and stays the same within a session, so that the prompt cache keeps it.
- Each line written for Claude has to earn its place against leaving it out: agents do what they are told, so a context file can add 20% or more to the cost.
- An instruction that has to be repeated becomes a lint, a test or a script, where one can hold it and the user agrees.

## Not known yet
- Long sessions, where the 1.7k tokens are sent with every request.
- Real decisions, whose heading may be needed to understand the rule.
- Files written by hand, without the entry format. The pilot then falls back to the list for the whole repo.
- Subagents get no session-start text; there `CLAUDE.md` works as before.

[Runs, script and the change as a patch](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.14/docs/v2/probes/V2-D37-tiny).
