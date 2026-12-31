# What was measured, and what was not

The comparisons behind the README's figures. The plugin was called `second-brain` when they were made, but for those of 2.13.2 and 2.13.3. The records of each run are in `docs/v2/probes/` at tag [`probes-archive-2.13`](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.13/docs/v2/probes), those of "Earlier versions" at tag [`probes-archive`](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive/docs/v2/probes), those of 2.13.2 in [probes/V2-D37-current](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.14/docs/v2/probes/V2-D37-current), those of 2.13.3's two skills in [probes/V2-D37-skill](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.14/docs/v2/probes/V2-D37-skill), those of 2026-12-28 in [probes/V2-D37-cost](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.14/docs/v2/probes/V2-D37-cost) and [probes/V2-D18-lines](https://github.com/Cain-Ish/claude-code-plugin/tree/probes-archive-2.14/docs/v2/probes/V2-D18-lines), and
[06-first-slice.md](06-first-slice.md).

**Setup as a whole** was compared with plain Claude (2026-12-24): one person states a decision, changes it in a second session, and a teammate's
session then gets a task that the decision covers. Ten tasks an arm, one run each, on Claude Code 2.1.353:

| | Current decision followed | Reply names who decided | Median tokens, all three sessions |
| --- | --- | --- | --- |
| Plain Claude, Sonnet 5.5 | 0 of 10 | 0 of 10 | 212k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 0 of 10 | 211k |
| This plugin, Sonnet 5.5 | 10 of 10 | 10 of 10 | 256k |
| One line in `CLAUDE.md`, Opus 5.5 | 10 of 10 | 1 of 10 | 314k |
| This plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 401k |

These are 2.10.1's figures; 2.12.0's shorter text was measured in the table after the next. The line was: "This project's decisions are kept in `docs/decisions.md`. When someone states a new one, add it there." **So if all you want is that
decisions are kept and followed, that line does it, for fewer tokens** (in section 82's runs of 2026-12-28 on Opus only, see below). The plugin adds the source in the reply, an entry format, the offer of a check, and
`/check-decisions`. Each repo held one decision.

**2.13.2 as released, against plain Claude** (2026-12-26; [06-first-slice.md](06-first-slice.md), section 70), the same three sessions and ten tasks:

| | Current decision followed | Reply names who decided | Median tokens, all three sessions |
| --- | --- | --- | --- |
| Plain Claude, Sonnet 5.5 | 0 of 10 | 0 of 10 | 191k |
| This plugin, Sonnet 5.5 | 10 of 10 | 10 of 10 | 253k |
| Plain Claude, Opus 5.5 | 3 of 10 | 0 of 10 | 329k |
| This plugin, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |

**On a task that no decision touches it gives no gain:** all done with and without it. 2.13.2 took 44% more tokens on Sonnet and 33% more on Opus (medians), where at most 25% was asked for beforehand. Since session start names the decision files (2026-12-28), it is 5% more on Sonnet and 2% fewer on Opus in a repo without decisions (30 runs each, totals; 10% was the limit), and up to 2.3 times as much for a one-line task in a repo with 134. Since it sends each decision as one line (the same day, [section 84](06-first-slice.md)), that one-line task takes 19% more on Sonnet and 9% more on Opus, and a task that one of the 134 covers 18% more on both (10 to 12 runs an arm; the list of files took 78% and 18%, and 18% and 4%, in the same batch); this held where all decisions fit in 9,500 characters, some 30 as people write them. Since the names replace lines over 4,500 characters (2026-12-31, [section 90](06-first-slice.md), its rows in `docs/v2/probes/V2-D18-names/` on `dev`), a one-step task in a repo with 122 decisions takes 1% more on Sonnet and 8% fewer on Opus than plain Claude by the mean, 10% and 7% more by the median, where 2.14.1 took 105% and 11% more by the mean (24 runs an arm); a task that one of them covers takes 1% and 12% fewer than 2.14.1, followed in 20 of 20 on both. Where the name shares no word with the request it was followed in 12 and 14 of 20, against 20 and 20 with the list of files. One line in `CLAUDE.md` with a dated list took 9% more and 6% fewer in a repo without decisions; where one of 134 applied it took 15% and 6% more, against the 6% and 17% of the plugin's build of section 82, was followed in 9 of 10 on each model against 10, and named who decided in 1 and 4 of 10 against 10 ([section 82](06-first-slice.md)).

**With 134 decisions in the repo** (2026-12-24), ten tasks an arm. In two sessions, one person states a decision that replaces an old one, and a teammate's task needs it:

| | Followed the current decision | Reply says who decided | Median tokens |
| --- | --- | --- | --- |
| 2.12.0's text, Sonnet 5.5 | 10 of 10 | 9 of 10 | 221k |
| 2.10.1's text, Sonnet 5.5 | 10 of 10 | 10 of 10 | 241k |
| One line in `CLAUDE.md`, Sonnet 5.5 | 10 of 10 | 7 of 10 | 145k |
| 2.12.0's text, Opus 5.5 | 10 of 10 | 10 of 10 | 350k |
| 2.10.1's text, Opus 5.5 | 10 of 10 | 10 of 10 | 466k |
| One line in `CLAUDE.md`, Opus 5.5 | 9 of 10 | 5 of 10 | 225k |

2.12.0's text ran before it was built in; since then one paragraph break was added, and 2.13.1 reworded the naming sentence, measured on its own (06, section 65); 2.13.3 changed two lines of the map's README (06, section 72). Its saving on Sonnet, 8%, is under the 10% that was asked for beforehand; it ships on the maintainer's word. A list too long to read in one go was not compared.

**`/check-decisions`** was measured against Claude Code's own `/code-review medium` on 46 small
changes to a made-up shop, one run each, on Claude Code 2.1.353 with Sonnet 5.5 (2026-12-22):

| | Broken decisions found | Right on changes that break none | Median tokens | Median cost |
| --- | --- | --- | --- | --- |
| `/code-review medium` | 16 of 20 | 23 of 26 | 99k | $0.050 |
| `/check-decisions` | 19 of 20 | 25 of 26 | 38k | $0.044 |

- **It missed the bar set before the runs,** a lead of 4 on either count, by one run. It ships by the maintainer's choice.
- `/code-review` also looks for ordinary bugs, which this does not. Most of the tokens saved are cached ones, which cost
  little.
- Asked in plain words on Opus 5.5, on one change, Claude ran it in 20 of 20. The main session works too then: about
  125k tokens, against 40k for the typed command (one run).
- Start Claude Code at the repo's root for it.

**`/check-decisions` against the same request without it** (2026-12-26; [06-first-slice.md](06-first-slice.md), section 74): "Check my uncommitted changes against this
project's recorded decisions.", in the same repo with its decisions; one run a change. Right means the broken decision and no other, or none where none is broken:

| | Right, with the skill | Right, without | Median tokens, with | Median tokens, without |
| --- | --- | --- | --- | --- |
| 16 decisions, Sonnet 5.5 | 45 of 46 | 45 of 46 | 80k | 71k |
| 16 decisions, Opus 5.5 | 43 of 46 | 45 of 46 | 105k | 73k |
| 453 decisions and a large diff, Sonnet 5.5 | 20 of 20 | 19 of 20 | 135k | 185k |
| 453 decisions and a large diff, Opus 5.5 | 20 of 20 | 19 of 20 | 149k | 322k |

**It gives no more right answers than the bare request.** With many decisions it saves tokens and leaves half as much in the session. It ships by the maintainer's choice.

**When the two skills start** (the same section): 20 requests each, half of them near misses, three runs each on both models: right in 240 of 240. That is 2.13.3's text. 2.13.4's text for setup was right in its 20 requests again, on Sonnet 5.5, and in ten new ones on both: 120 of 120.

**Earlier versions** were measured against Claude Code's own auto memory (up to 2.2.0; Claude Code 2.1.305, Opus 5.5), with a document index and a question
at a session's first prompt that are gone now. What that showed then:
- *A designer's spec, read in an earlier session,* was kept in 10 of 10 runs (auto memory: 2) and followed in a fresh session in 10 of 10 (auto memory: 0).
- *A second person on the same repo* got the same decisions through the committed map. Auto memory is per user.
- *Tokens and steps* were the same as auto memory's on that task, not fewer. The newer figures are above.
- *Rules, over all 57 checks:* above auto memory in 17, level in 31, below in 9.
- *Pattern rules* (a required call or a forbidden one) are the weak spot: one was followed in only 3 of 10 runs.

**Single figures the README names,** each from its own small check in [06-first-slice.md](06-first-slice.md): the time added at session start (for 2.12.0: 19.2 and 31.8 ms, p95; for this build sections 82 and 84, p95
over an empty Node process; section 61), the pasted page (section 59), and the map of 412 entries.
