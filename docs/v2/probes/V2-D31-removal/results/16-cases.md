# 06 section 16: the test cases deleted and edited (written before the first counted run)

From the uncounted discovery run of 2026-12-21, on build commit 788a3005 with the tests unedited:
- every file that imports `dream.mjs` stopped at that import;
- run again with an empty stand-in `dream.mjs`, `fix261`, `fix8l` and `fix8o` named their failing cases one by one;
- `fix8k-hook` failed Q-10, and `trial8e` failed (7);
- `fix8k-trial` passed;
- `selftest.mjs` stops at its first failure, so its cases come from greps for `dream`, `FILES`, `Created`,
  `unchanged (`, `loadState`, `lastDream`, `startText(`, `DUE` and `gitattributes`.

**Ground "dream only":** every assertion in the case exercises `dream.mjs`, the due line, the dream's state, or the
dream's skill or analyzer text.

## Deleted files (dream only)
`dream8c.mjs`, `dream8d.mjs`, `dream8f.mjs`, `fix8k-dream.mjs`, `fix8m-dream.mjs`. Their `PRIVATE` cases move (below).

## selftest.mjs
| Place | Case | Action |
| --- | --- | --- |
| import, line 10 | `prepare, finish, abort, mapReads, PRIVATE` from dream.mjs | edited: `PRIVATE` from trial.mjs |
| import, line 13 | `dreamDue`, `loadState` | edited: dropped (gone from map.mjs); `dreamLeft` stays |
| OUTCOME_S | `skills/dream`, `agents/dream-analyzer.md`, `templates/gitattributes.txt` | edited: rows dropped; the listed folders are `skills` and `templates` |
| S7 header | the one plugin agent, the dream's analyzer | edited: there is no `agents/` folder (D18: no plugin agent) |
| S7 header | the dream skill's grant | deleted (dream only) |
| skills list | `['dream', 'setup', 'status', 'tailor']` | edited: `['setup', 'status', 'tailor']` |
| G-2 | the dream writes drafts by tailor's guidelines | deleted (dream only) |
| D18 tripwire, 8e | script lists naming `dream.mjs`; trial.mjs may import `./dream.mjs` | edited: `dream.mjs` dropped from the lists |
| S6 | "the only state written: one dirs.log line" | edited: session start writes no state; the data folder stays absent |
| S6 | the three due conditions, cleanup, seen, never-dreamed, malformed state, CRLF dirs.log | deleted (dream only) |
| S6 | the person's due line in systemMessage, none in context | edited: a 2.7.0 state with 10 unseen sessions gives no due line, in either output, for `cli` and `sdk-cli` |
| S5 | TEMPLATES lists `dreams.md` and `.gitattributes` | edited: both dropped |
| S5 dirty | "For you: .gitattributes lacks" | edited: setup proposes nothing for `.gitattributes` |
| 4b gaNoNewline | the merge line appended | edited: a committed `.gitattributes` stays byte-unchanged and is not named |
| 4b pins | `project-map/README.md` pinned at 2.7.0's hash | edited: pinned at 2.8.0's hash; 2.7.0's hash and text listed as earlier |
| 4c | the analyzer has no failure kind | deleted (dream only) |
| 5a | the dream skill's rule and skill lines | deleted (dream only) |
| 5c | D33 (M): the dream asks before any walk | deleted (dream only; found while editing, before any counted run) |
| S7 block | the dream's deterministic steps, `mapReads`, `loadState` | deleted (dream only) |
| N12 | `PRIVATE`: a version pin is not an address | kept, `PRIVATE` now from trial.mjs |
| S8 | "Dreams:" line and "A dream is due" line | edited: a repo with 2.7.0's state shows neither |
| S8 | `dreamLeft` text | edited: the new lock note |
| spawned files | `dream8c`, `dream8d`, `dream8f`, `fix8k-dream`, `fix8m-dream` | deleted with their files |

## fix8l.mjs
| Case | Action |
| --- | --- |
| 1 no flag: dream; 2 when Claude starts dream | edited: `dream` dropped from the skill tables |
| 3 the due line | deleted (dream only) |
| 3 the cap holds with the line | edited: the cap holds, with the cut counted, without the line |
| 4 permissions in the README | edited: the new sentence, `Skill(second-brain:status)` |
| 10 P-3; 12 P-13; 14 R-d (both); 16 L-7; 21 (four); 22 [private]; R4; R7; A1 | deleted (dream only) |
| 13 R-c the placement table | edited: the dream sentence dropped; the table row and tailor's line stay |
| R2 no due line for any sdk- entry point | edited: no due line for any entry point, `cli` included |
| R11 no due line while a dream runs | edited: with a lock, the new lock note, and no due line |
| A4 commands through the Bash tool | edited: the dream skill's condition dropped |

## fix261.mjs
| Case | Action |
| --- | --- |
| AU-3, AU-6, AU-10, AU-13, AU-20, R-1, R-2 | deleted (dream only: each calls `prepare`, `finish` or the dream's CLI) |
| AU-18 session ids | edited: `PRIVATE` from trial.mjs |

## fix8o.mjs
| Case | Action |
| --- | --- |
| 2 user memory refused | deleted (dream only: `prepare`) |

## fix8k-hook.mjs
| Case | Action |
| --- | --- |
| Q-10 a grown transcript counts | deleted (dream only: `unseenIn`, the dream's seen set) |

## trial8e.mjs
| Case | Action |
| --- | --- |
| (7) texts | edited: the dream skill's review handoff condition dropped (D33's handoff goes with the dream) |

## Moved into fix8k-trial.mjs, unchanged in their inputs
- fix8k-dream D-2 key shapes (`PRIVATE`'s lists);
- fix8m-dream 3 Q-14 (`PRIVATE`'s lists);
- fix8m-dream R1-R3 (its `PRIVATE` lists; the digest half is dream only);
- fix261 AU-18 stays where it is, edited as above.

Helpers that only deleted cases used are removed with them.

## Found by attempt 1 (not in the list above)
| Place | Case | Action |
| --- | --- | --- |
| selftest PM8 | the product-line count walks `agents/` | edited: `agents` dropped from its folder list |
| selftest epoch (line 138) | the product hash | edited: the new hash recorded with its epoch, by the test's own message (found by attempt 2) |
| S8 fresh setup (line 1201) | the map file count after a fresh setup, 3 | edited: 2, since dreams.md is no longer created (found by attempt 3) |

## Corrected by check (i)
- `dream8d` was not wholly dream only. Its "(4) and (5) texts" case also pinned map-review's template text and setup's
  earlier hash `7ff1c09c889ebe9c`. Both stay covered: by the self-test's template hash pin, and by setup's earlier-list
  case. Nothing is lost; the ground above was wrong as written.
- fix261's AU-3 also asserted that session start runs no git command but `ls-files`. That property is kept, and no
  test covers it now. Its case is a follow-up (#115).
