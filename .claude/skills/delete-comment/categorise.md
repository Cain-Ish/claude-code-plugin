You are auditing code comments in this repository (read-only; change no file but your result). The batch file named
below holds comment blocks as JSON: id, file, start/end line, text. Open each block's file around those lines to see
the code it sits on.

Put each block in exactly one category:
- tautology: says what the code right below or beside it already shows (names, what a call does, a section label).
- stale: names code, behaviour, versions or files that no longer hold (check the code; e.g. a function or flag that no
  longer exists, a count that no longer matches).
- excuse: admits a known limit, hack or shortcut in the implementation (often starts "shortcut:"), which a fix could
  remove. Not an excuse if it names a risk the ledger explicitly ACCEPTS as a decision; then it is a decision.
- decision: records an important, non-obvious decision or the evidence for it (why this way, a measured number, a
  platform quirk, a security or data-loss guard).

For every decision, find where the same fact already lives in docs/v2/DECISIONS.md or docs/v2/06-first-slice.md.
Comments cite ids such as D14, V2-D18, "06, 8k", "06, section 4, 4a", Q-13, H7, AU-12, N5, 2o, S5. Grep for the id
and read the text there. Set "ledger" to "<file>: <a short exact phrase from that text, under 12 words, that you can
grep>" ONLY if that text states the comment's specific fact (the why, the number, the quirk); otherwise set "ledger"
to null. A cited id alone is not enough; a heading match alone is not enough.

For every excuse, give "limit" (one sentence: what does not work) and "fix" (one sentence: what would remove it).

Write a JSON array, one object per block, in batch order, to `<batch>.result.json` beside the batch file:
{"id": "...", "category": "tautology|stale|excuse|decision", "reason": "<under 20 words>", "ledger": "..."|null,
 "limit": "..."(excuse only), "fix": "..."(excuse only)}
Cover every block, none skipped. Then reply with one line: the count per category.
