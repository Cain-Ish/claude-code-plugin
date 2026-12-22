---
name: tailor
description: Tests an agent, skill or path rule of this repo, a draft or live, against a run without it. It writes the cases, judged by the repo's own check scripts, and shows what the trial would run. Use when asked to test an agent, skill or path rule here, or whether one helps.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/trial.mjs" cli:*)
argument-hint: "cases <path> | show <name>"
---
# Tailor

```!
node "${CLAUDE_PLUGIN_ROOT}/scripts/trial.mjs" cli <<'SECOND_BRAIN_WORDS_q7Xk2Vw9'
$ARGUMENTS
SECOND_BRAIN_WORDS_q7Xk2Vw9
```

The output above is the script's. If it shows a trial, or says the trial stopped or how one starts, give it to the user as it is and
stop, with the `! node` line on a line of its own, exactly as printed: not quoted, not in code marks. Never run `trial.mjs` yourself: a trial starts only when the person types the line that
begins with `! node`, which `show` printed, after reading it. Read the repo with Read, Grep and Glob, not Bash.

Otherwise, write the cases for the artifact it names, or for the one under `.claude/` that the user means. This skill
makes, changes, promotes and commits no artifact. If the user wants one made, make it as you would without this
skill, write no cases, and tell them that it is live from the next session.

## The cases

Write `.project-map/evals/<name>.json`, where `<name>` is the skill's folder, or the agent's or rule's file name without `.md` or `.draft`:
```
{ "artifact": "<its path>", "runs": 3, "cases": [
  { "id": "<a-slug>", "prompt": "<what a person would type>", "tools": ["Read", "Edit", "Skill"],
    "check": ".project-map/evals/checks/<name>-<id>.mjs" }, …,
  { "id": "<a-slug>", "prompt": "<a task where it should not be used>", "tools": ["Read", "Edit", "Skill"],
    "use": false, "check": "…" } ] }
```
- **`runs`** is 3 to 5. A session has only the tools its case lists, so every case of a skill lists `Skill`, and every
  case of an agent lists `Agent`. List `Bash` only when the task needs it.
- **Three cases or more,** taken from real sessions or the user's own examples, one of them where it should not be used.
- **A should-use case's prompt** reaches the artifact as a person would. A skill's says the task, never the skill's
  name (the trial refuses one that names it), since a prompt that names it tests the name. A skill only the user
  starts is the exception: its prompt starts with `/<name>` (the trial checks). An agent's prompt names it, as "the
  `<name>` agent, if this repo has one; otherwise do it yourself": Claude hands a new agent a task only by its name,
  and the run without it then does the task itself.
- **The case where it should not be used** (`use: false`) never invokes it: no `/<name>`, and no agent's name.
- **Each judged by a check script:** Node, run alone in the session's working folder, importing no file beside it. It
  exits 0 or 1 on what was produced, a file or a value, never on the path taken, and never by a model.
- **A check accepts any wording of the fact,** and reads what changes (a version, a step's state) from the copy's own
  files, never from today's values: the trial copies the latest commit.
- **A test of the checks** matches each fact exactly as its check does. Run each check with one plain
  `node <check file>` command in the Bash tool: no `$()`, `&&`, pipes or PowerShell. Write no other file to test it.
  A check for work still to be done exits 1 on the repo as it is: that is right, so never loosen it.
- **For an artifact that has changed,** keep its cases and add the one it missed. A change that only makes these cases
  pass is not a better artifact.

Then tell the user the case file's path, and that a trial runs only from what the last commit holds, plus the draft if
it is one. Ask them to commit the case file, its checks and a live artifact, then type `/second-brain:tailor show <name>`, read what
it will run, and type the `! node …` line it prints, themselves. Stop here.
