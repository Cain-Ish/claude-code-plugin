---
description: Checks that Node and git are present for the project map, and counts its files not yet committed.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" onboard:*)
---

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/hook.mjs" onboard`

Report the result above to the user in at most four lines.
