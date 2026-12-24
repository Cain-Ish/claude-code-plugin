Session start is faster. It no longer runs `git`, which took most of its time.

Added at the 95th percentile, 200 calls, both versions in the same run on a quiet 32-thread Windows machine:

| | 2.10.0 | 2.10.1 |
| --- | --- | --- |
| 1 session | 49 ms | 15 ms |
| 8 sessions at once | 86 ms | 31 ms |

## Changed

- Session start still tells you when git is not on your `PATH`. When git does not trust the folder or cannot read the repo, `/second-brain:setup` now says so, and why.
- On a Mac without the Command Line Tools, session start no longer notices that git is missing: a placeholder named `git` is there.

## Upgrading

1. `claude plugin marketplace update second-brain`
2. `claude plugin update second-brain@second-brain`

From 2.10.0 there is no need to run `/second-brain:setup` again. From an earlier version, run it, review the diff and commit it.
