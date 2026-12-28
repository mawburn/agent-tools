# Questions about this plugin

Answer in a few plain sentences, only what was asked. Look up exact values instead of repeating them from memory. Say so when nothing here answers it.

**What it does.** Invented professional QA testers use an app, a command-line tool or a document as strangers. A checker replays every bug, each tester is interviewed, and there is one report. Testers see only the product: not its code, its internal documents or each other's notes.

**What to type.** Plain English, in any order. Leave a command empty and it asks.

- `/test-personas:test-personas the checkout page, 2 testers, skim`
- `/test-personas:test-personas our whole signup, with Odell and Rowan`
- `/test-personas:new-persona 3 testers, ages 55 to 75, one impatient`
- "Ask Rowan why the total bothered them", also days after the test

**Before it starts.** The user sees each tester, their job and their limits, and nothing starts until they agree.

**Personas.** They say who a tester is and how they test, never what. The job is written for each test, from the request first, then the project and what is remembered. New ones are saved in the project, or in `~/.test-personas/personas/` if the user wants them in every project. Four examples are in [personas/](../personas/).

**Depth.** `skim`, `standard` or `deep`. [brief.md](brief.md) says what each means, and [settings.md](settings.md) has the action limits.

**Settings.** All optional. [settings.md](settings.md) has the defaults and what wins. If the user wants one changed, offer to do it.

**Where things go.** `.test-personas/` in the project: `personas/`, `settings.json`, and a folder in `runs/` for each test, with `REPORT.md`, `BUGS.md` and each tester's notes and pictures.

**Cost.** It follows the number of actions, so fewer testers and `skim` cost least. In trials, two testers on a small one-page app cost about $1.25 at list prices, with the default model. Long tests stop after 60 actions and show the cost so far, unless `askLater` is off.

**Asking testers later.** In the session that ran the test, a tester remembers it all. That session can be closed and resumed days later, as long as Claude Code keeps it, 30 days by default. In any other session they answer from their notes, and the answer says so.

**Limits.** Testers are AI models playing people, and no substitute for watching a person. They cannot judge sound or animation. Phone apps and comparing one test with the next are not supported.
