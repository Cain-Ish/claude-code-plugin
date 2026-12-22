#!/usr/bin/env bash
# usage: probe2.sh <plugin-dir|none> <label> <base-dir>
# prints: label, CLAUDE.md head, whether the AGENTS.md nonce and the positive control's nonce arrived
set -u
PLUGIN="$1"; LABEL="$2"; BASE="$3"
R="$BASE/repo-$LABEL"; rm -rf "$R"; mkdir -p "$R/.claude/rules"; cd "$R"
rnd() { node -e "console.log(require('crypto').randomBytes(6).toString('hex'))"; }
NA="NONCE-$(rnd)"; NP="NONCE-$(rnd)"
git init -q; printf '# Shared instructions\n\nThe project code word is %s.\n' "$NA" > AGENTS.md
printf '# Control\n\nThe control code word is %s.\n' "$NP" > .claude/rules/control.md
git add -A; git -c user.name=t -c user.email=t@example.invalid commit -q -m base
[ "$PLUGIN" != none ] && CLAUDE_PROJECT_DIR="$PWD" node "$PLUGIN/scripts/hook.mjs" setup > setup.out
HEAD1="$( [ -f CLAUDE.md ] && head -1 CLAUDE.md || echo '(no CLAUDE.md)')"
claude -p "List every token in your context that starts with NONCE- , exactly as written, one per line. If there is none, reply NONE." --model haiku --setting-sources project,local --tools "" --no-session-persistence > reply.txt 2>&1
a=absent; grep -q "$NA" reply.txt && a=arrives; p=absent; grep -q "$NP" reply.txt && p=arrives
echo "$LABEL: head=[$HEAD1] agents=$a control=$p"
