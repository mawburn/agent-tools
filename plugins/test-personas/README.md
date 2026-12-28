# test-personas

Invented QA testers use your app, command-line tool or docs as strangers, and tell you what broke, what confused them and what they liked. Each has their own attitude, habits and blind spot. A checker replays every bug, and you get one report.

![A conversation in three steps. A test starts with the testers Rowan and Odell. Claude fixes a typo while they work, and reports what they found. Then Rowan explains why they tried a pickup date in the past, what to fix first, and why they would not lend their own tools through it yet.](demo.svg)

*From a real test of the [trial page](test/trial/index.html), shortened.*

Say what you want in plain English:

```
/test-personas:test-personas the checkout page, 2 testers, skim
/test-personas:test-personas follow docs/install.md as a beginner would
/test-personas:test-personas our whole signup, with Odell and Rowan. I want to know where people would give up
/test-personas:new-persona 3 testers, ages 55 to 75, one impatient, all deep
/test-personas:test-personas how does this work, and what does it cost?
```

Leave a command empty and it asks. "Test this with personas" works too.

## What happens

1. Claude picks testers and writes each one a job from your request, the project and what it remembers. You see them, and nothing starts until you say go.
2. It tries the controls itself, so that a missing one does not come back as a bug in your app.
3. The testers work at the same time, each in a separate browser. They never see the code or each other's notes.
4. After 60 actions, testers with more to do stop, and you see the time and tokens used before you agree to the rest.
5. A checker replays every bug: confirmed, not reproduced or intended.
6. Each tester is interviewed alone, with your questions word for word.
7. The report also says what was not tested.

Everything is saved in `.test-personas/runs/` in your project. Add that to `.gitignore` if you do not want it in the repository.

**Ask them later.** "Ask Rowan why the total bothered them" works days afterward. In the session that ran the test, the tester remembers it all, for the 30 days that Claude Code keeps them. Anywhere else, they answer from their notes, and Claude says so.

## Personas

Four examples are included: [Kenji](plugin/skills/test-personas/personas/kenji.md) (impatient, skim), [Linnea](plugin/skills/test-personas/personas/linnea.md) (patient, standard), [Rowan](plugin/skills/test-personas/personas/rowan.md) (skeptical, standard) and [Odell](plugin/skills/test-personas/personas/odell.md) (breaks things, deep).

Make your own with `/test-personas:new-persona`, or write a file as [template.md](plugin/skills/new-persona/template.md) shows. They are saved in your project, in `.test-personas/personas/`. Commit them and your team has the same testers. To use one in every project, say so, and it goes in `~/.test-personas/personas/` instead. If both have a persona with the same name, the project's is used.

Personas are not tied to a kind of product, because the job is written for each test.

## Settings

All optional, in `.test-personas/settings.json` in a project or in your home folder. You can also ask Claude to change them. These are the defaults:

```json
{
  "testers": 3,
  "model": "sonnet",
  "effort": "medium",
  "actions": { "skim": 20, "standard": 60, "deep": 150 },
  "askLater": true
}
```

[settings.md](plugin/skills/test-personas/references/settings.md) explains each one. With `askLater` off, the test runs from start to finish as a Claude Code workflow, without the stop for costs, and testers can only answer later from their notes.

Cost follows the number of actions. For something small, ask for one or two testers and `skim`.

## What works where

| | Claude Code | Codex, Pi and others |
|---|---|---|
| Making personas | Yes | Yes |
| Running a test | Yes | Not tried. It needs an agent that can start other agents |
| Waking a tester later | Yes | Only from their notes |
| `askLater` off | Yes, on plans with workflows | No |

Browsers are driven with [Playwright's command line](https://github.com/microsoft/playwright-cli). Claude asks before it installs it. If your project has another way to drive the product, Claude uses that instead.

## How far to trust it

The testers are AI models playing people. They find real bugs and real confusion, but they are no substitute for watching a person. They cannot judge sound or animation, and differences between them can be chance.

## Not supported yet

Phone apps, sound, animation, and comparing one test with the next.

## Development

Run these from this folder, after `npm install` for the type check:

```sh
npm run typecheck
node --test "test/*.test.mts"
claude plugin validate plugin --strict
```

The tests cover the files, not how well agents follow them. Before a release, try it on [test/trial/index.html](test/trial/index.html), a small page with seven planted bugs. Copy only that file somewhere else, serve it, and test it with two testers. Then compare with [PLANTED.md](test/trial/PLANTED.md).

- A skill folder must work when copied alone, so nothing in it links to a file outside it.
- Testers must learn nothing about the product from the lead. Keep hints out of the brief and the job.
