---
name: measuring
description: How the plugin is measured: tests, probes, their systems and limits. Read it before planning or running one.
---
# Measuring

### the cost a release may have
> On tasks that no decision touches, the plugin costs at most 10% more tokens than plain Claude, and recorded decisions are followed in at least 9 of 10. A release that misses either goes out only on the user's word.

- id: cost-limit-10
- status: narrowed 2027-01-01 by release-without-asking: both limits stand; until the plan is finished, Claude asks only about a release that costs more than the user has accepted so far, or in which decisions are followed in fewer than 9 of 10
- source: the user, who said "build the cost fix" to this limit as Claude proposed it, 2026-12-28
- verified: 2026-12-28 proposed by Claude, and the user answered "build the cost fix" without naming the limit; met in a repo without decisions (docs/v2/06-first-slice.md, section 82); by a one-step task in a repo with 134 it is met on Opus 5.5 (9%), not on Sonnet 5.5 (19%), and where the decisions do not all fit it is met on neither (18% and 78%) (section 84). In 2.15.0: for 122 decisions at the limit on both (9.6% and 9.5% on a bare request; one-step tasks 1% more and 8% fewer by the mean, 10% and 7% more by the median), and by the same rate over it from some 130 on; followed in 20 of 20 under a plain name, in 12 and 14 of 20 under one that shares no word with the request (section 90)

### the cost of the next release
> Accept it

- id: next-release-over-the-limit
- source: the user (answer to "Accept the extra cost on Sonnet's tiny tasks for the next release?", shown with 19% more tokens on Sonnet where the decisions fit, and 78% on Sonnet and 18% on Opus where they do not), 2026-12-28
- status: done 2026-12-28: it covered 2.14.0, which is released
- verified: 2026-12-28 stated by the user; it holds for the release after 2.13.6 only, and cost-limit-10 stands for later ones

### the cost of 2.14.1
> Yes

- id: cost-of-2-14-1
- source: the user (answer to "Accept 2.14.0's extra token cost for 2.14.1 too?", shown with 19% more tokens on Sonnet and 9% on Opus for tiny tasks where the decisions fit, and 78% and 18% where they do not), 2026-12-30
- status: done 2026-12-30: 2.14.1 is released
- verified: 2026-12-30 stated by the user; it covers 2.14.1 only, and cost-limit-10 stands for later releases

### the cost of 2.15.0
> Release it

- id: cost-of-2-15-0
- source: the user (answer to "Release the lower-cost version as 2.15.0?", shown with 1% more tokens on Sonnet and 8% fewer on Opus for a small task in a repo with 122 decisions, over 10% on a very short request from about 130 on, calculated, and a decision followed in 12 and 14 of 20 where its name shares no word with the request), 2026-12-31
- status: done 2026-12-31: 2.15.0 is released
- verified: 2026-12-31 stated by the user; it covers 2.15.0 only, and cost-limit-10 stands for later releases

### the cost of 2.16.0
> Yes release

- id: cost-of-2-16-0
- source: the user (answer to "Do you accept this cost and want me to release 2.16.0 to `main`?", shown with about 12.5% more tokens than plain Claude on a one-word request in a project with about 180 decisions, as in 2.15.0), 2027-01-01
- status: done 2027-01-01: 2.16.0 is released
- verified: 2027-01-01 stated by the user; it covers 2.16.0 only, and cost-limit-10 stands for later releases

### the cost of 2.17.0
> Yes

- id: cost-of-2-17-0
- status: done 2027-01-01: 2.17.0 is released; run again before it, 12.6% on Sonnet 5.5 and 12.4% on Opus 5.5
- source: the user (answer to "Do you accept that cost and want me to release 2.17.0 to `main` and update your three installs?", shown with about 12.5% more tokens than plain Claude on a one-word request in a project with about 180 decisions, measured before this change and not rerun), 2027-01-01
- verified: 2027-01-01 stated by the user; it covers 2.17.0 only

### how value is shown
> By running it: ten valid runs an arm, one CLI version and one model a comparison, checks that a script decides, and bars set before the first run. Plain Claude runs with auto memory on. Tokens are summed over `modelUsage`, so subagents count. The plugin claims no token saving over plain Claude; cost is a limit it has to meet.

- id: measured-value
- source: the user (the run count was Claude's proposal, which the user accepted), 2026-10-20
- verified: 2026-12-28 read in the ledger (V2-D17, V2-D19, V2-D37, V2-D10 in docs/v2/DECISIONS.md)

### probe runs and their limits
> we have subscription for claude so cost is not a issue - more usage limit and restarts

- id: usage-limits-not-usd
- source: the user, 2026-10-22
- status: narrowed 2026-12-28 by cost-and-performance-first: holds for what our own test runs cost, not for what the plugin costs the people who use it
- verified: 2026-11-25 copied from the agent's notes, where it was saved on 2026-10-22

### systems the checks run on
> Skip Linux for now and focus on windows and mac only

- id: skip-linux-for-now
- source: the user, 2026-11-24
- origin: dream 2026-11-25
- verified: 2026-11-25 accepted in review
