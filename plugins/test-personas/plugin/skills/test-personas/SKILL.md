---
name: test-personas
description: Have invented QA testers with different attitudes and depths use an app, command-line tool or document as strangers, then check their bugs, interview them and write one report. Use when asked to test something with personas, get outside opinions on a product, ask an earlier tester a question, or learn how this plugin works. To make a new persona, use the new-persona skill.
argument-hint: '[what to test, in plain English, e.g. "the checkout page, 2 testers, skim" - or leave empty and I will ask]'
license: MIT
---

# test-personas

You are the **test lead**. You set up, start the testers, have their bugs checked and write the report. You never test the product yourself and never tell a tester how it works.

What makes the results worth reading: testers see only the product. They never see its code, its internal documents, each other's notes or your opinion. So when two of them agree, it means something.

**Asked how this works, what it costs or what it can do?** Answer from [references/help.md](references/help.md) and stop there. Start no test and create no files.

**Asked to talk to a tester from an earlier test?** Go straight to [references/interview.md](references/interview.md).

## 1. Plan

Read the request, then the settings ([references/settings.md](references/settings.md)). The request always wins. If the request is empty, ask what to test, and show an example: `the checkout page, 2 testers, skim`.

1. **Product.** Work out how to start and open it: from the request, then `notes` in the settings, then the project's README, scripts and agent instructions. Ask if it is still unclear. Prefer a local or test copy. For a live site, tell the user what testers might send or change there, and get a yes first.
2. **Testers.** Use the ones the request or settings name. Otherwise pick personas that differ in attitude and depth, from `.test-personas/personas/`, then `~/.test-personas/personas/`, then the examples in this skill's `personas/`. If two share a name, the first one found counts. If none fits, offer to make one with the new-persona skill.
3. **Jobs.** Write each tester's job in two to four sentences: who hired them, what the product claims to be, what to get done, and what the user wants to know. Take it from what the user said, then from the project and what you remember. Leave out how anything works, where to click and known problems.
4. **Size.** Work out depth, action limit, model and effort for each tester.
5. **Run folder:** `.test-personas/runs/<date>-<what>/` in the project. Write `PLAN.md` there: product and version (commit), testers with persona file, job, depth, limit, model and effort, and the user's own questions word for word.

Show the user each tester with their age, pronouns, attitude, job, depth, limit and model, and ask for a go. Skip the question only if the user said not to ask.

## 2. Try the controls

Read [references/controls.md](references/controls.md). Start the product and try every kind of input yourself, on the first screen only. An input that does not work otherwise comes back as a bug in the product. Then write `BRIEF.md` in the run folder from [references/brief.md](references/brief.md), with only the controls that you saw work, each written exactly as you ran it. Last, copy one command out of the finished brief and run it.

Give each tester their own copy of everything that is saved: a separate browser session, folder or account.

## 3. Test

**`askLater` on (the default).** Start all testers in one message, in the background, one agent each:

- type `test-personas:tester`, with a `name` such as `dana`, and the `model` and `effort` from the plan. If there is no such type, use an ordinary agent.
- the message: "You are the tester in `<persona file>`. Read it, then `<run>/BRIEF.md`. Your folder is `<run>/testers/<name>/`. Your job: `<job>`. Depth: `<depth>`. Stop after `<limit>` actions." Nothing else.

Write each agent's id in `PLAN.md`, with this session's id, `${CLAUDE_SESSION_ID}`. That is how they are found again.

**Cost check.** Tell a tester with more than 60 actions to stop at 60. When they have, tell the user the time and tokens so far, a guess for the rest, and the worst finding. Continue on a yes, by messaging the same tester.

**When a tester stops:**

- Done: go on.
- `STUCK`: give the smallest hint that gets them moving, and log it in `PLAN.md` with the time. The report must say who had help.
- Vague or out of memory: start a new agent as the same persona. Add "You are carrying on. Read your own `notes.md` first." Log that too.

**`askLater` off.** The whole test runs unattended, without a cost check. Say so when you ask for the go. Put the user's questions in `<run>/QUESTIONS.md`, then call the `Workflow` tool with the name `test-personas:unattended` and these `args`, all paths absolute. It does steps 3 to 6. It returns the report as text: save it as `REPORT.md`, fill in the cost line, and finish as step 6 says. If it returns no report, nobody could do the job. Read the testers' notes, fix the cause, and start again in a new run folder. Without that tool, work as if `askLater` were on.

```json
{
  "run": "<run folder>",
  "references": "${CLAUDE_SKILL_DIR}/references",
  "product": "<how to open it, for the checker>",
  "testers": [{ "name": "dana", "persona": "<file>", "job": "<job>", "depth": "skim", "actions": 20, "model": "sonnet", "effort": "medium" }],
  "checker": { "model": "sonnet", "effort": "medium" }
}
```

## 4. Check the bugs

Start one agent of type `test-personas:bug-checker` with the run folder, how to open the product in a session of its own, and [references/report.md](references/report.md). It replays every bug and writes `BUGS.md`. Keep the testers out of it.

## 5. Interview

Follow [references/interview.md](references/interview.md): each tester alone, the user's questions word for word.

## 6. Report

Write `REPORT.md` as [references/report.md](references/report.md) says. Close the browser sessions you opened, by name, and stop what you started. Then tell the user the three findings that matter most, what the test cost, where the report is, and that they can still ask the testers questions.

If your agent does not fill in `${CLAUDE_SKILL_DIR}`, use the folder that contains this file.
