# Section 18's case list (written 2026-12-22, before the self-test's next run)

Found by grep in `plugin/test/` for `INSTRUCTION`, `startText`, `session-start`, `For you`, `team-memory section`,
`Added to files`, the product hash and the line-count pin. Attempt 1 (three runs before this list) is counted as failed.

## Edited cases
- `selftest.mjs`, the product hash: the new epoch.
- `selftest.mjs`, "the templates obey Anthropic's rules": `CLAUDE.md` under 40 lines becomes under 200 (section 18's
  amendment).
- `selftest.mjs`, `headingInner` and `headingInnerBoth`: a committed `.claude/CLAUDE.md` holding "## Team memory" now
  gains the capture instruction. Their `want` holds the appended text; their `not` ("team-memory section") is kept.

## New cases
- `selftest.mjs`: the template is its base text, a blank line, `INSTRUCTION` and a newline; the base holds no
  instruction.
- `selftest.mjs`, setup: `claude2.7.0`, `claude2.7.0Edited`, `claude2.7.0Crlf` (append), `claude2.7.0Unstaged` (a
  "For you" line, file unchanged) and `headingInstructed` (an indented copy is recognised; nothing appended).
- `selftest.mjs`, session start (`instr`): sent when no file holds it, left out for `CLAUDE.md`, a CRLF copy with
  changed spacing, and `.claude/CLAUDE.md`; sent when the copy was edited.
- `selftest.mjs`: past the cap, the text without the instruction lists more directories, and both stay under it.

## Unchanged, checked by grep
- Session-start assertions that expect `INSTRUCTION` (`selftest.mjs` 267, 493, 568, 606, 687, 706, 732): their repos
  hold no `CLAUDE.md` with the instruction, so the hook still sends it.
- `fix261.mjs` AU-8 and `fix8l.mjs` 3 call `startText(idx)`, whose default lead is the instruction.
- `fix261.mjs` AU-14: a UTF-16 `CLAUDE.md` built from the new template holds the instruction, so setup appends
  nothing; its check reads only the team-memory line.
- `fix8k-hook.mjs` session starts compare git calls and timing, not the text.

## After attempt 3 (2026-12-22)
Attempt 3 passed every case up to the new past-cap case, which failed on its own fixture: 400 directory lines of about
20 characters stay under the 10,000-character cap, so nothing was cut. The fixture now uses `fix8l.mjs`'s 400
`packages/package-<n>/` lines. Each new case was run outside the self-test before attempt 4 (cut at 235 directories
with the instruction, 289 without).

## Added on check (g)'s review (2026-12-22)
- **Unchanged, checked by grep:** the setup cases whose expected text holds the section: `SECTION` and `TPL` are cut
  from the template, so their expectations now carry the instruction with no change to the case (`claudeMd`, the
  `dotClaudeOnly`, `both` and `crlf` cases, and the AGENTS cases).
- **Paths no case drives** (to #115, not added after attempt 4 passed): `instructed()`'s size cap, inside-the-repo
  check and UTF-16 decode; `onboard`'s lead (reverting it to `startText(idx)` passes every case).
