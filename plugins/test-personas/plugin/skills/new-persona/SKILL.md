---
name: new-persona
description: Make new QA tester personas from a plain-English description - how many, age range, background, attitude, testing depth, needs. Use when asked to create, add or change a test persona or an invented tester. To run a test with personas, use the test-personas skill.
argument-hint: '[describe them in plain English, e.g. "3 testers, ages 55 to 75, one impatient" - or leave empty and I will ask]'
license: MIT
---

# new-persona

Make invented people who are professional QA testers. A persona says who they are and how they test. It never says what they test: they get a job for each test, so the same persona works for a shop, a game, a command-line tool or a manual.

**Asked a question about personas instead?** Answer it in a few plain sentences from this file and [template.md](template.md), and create nothing. Questions about running a test, its cost or its settings belong to the test-personas skill: use it if you have it.

## 1. Read the request

Plain English, in any order. All of it is optional:

- how many (one, if not said)
- age or age range, pronouns, background, where they are from, years in QA, comfort with technology
- attitude, depth, habits, blind spot, needs such as keyboard only
- a few lines each, or a full page (a few lines, if not said)
- where to save them
- model and effort, only if this tester should differ from the settings

**Nothing said at all?** Ask one short round of questions: how many, attitude, depth, and anything they must have. Start with an example, so they know they can type it next time: `3 testers, ages 55 to 75, one impatient, all deep`.

**Something said?** Do not ask about the rest. Fill it in. Ask only when two parts contradict each other or a guess would likely be wrong.

## 2. Look at who exists

Read the personas in the project's `.test-personas/personas/` and in `~/.test-personas/personas/`. New ones must differ from these and from each other in attitude, habits and blind spot, not only in name and age. Never overwrite a file unless asked to change that persona.

## 3. Write them

Follow [template.md](template.md). Write only its bullet lines, one or two sentences each. Leave out "A bit more" unless the user asked for a full page or more detail, even if other personas have it. What makes a persona useful:

- **Every line changes what they do.** "Reads every error message twice" does. "Likes coffee" does not.
- **Attitude shows in decisions:** when they give up, what they let pass, what they check again.
- **The blind spot is real.** It is something that they will miss, not a strength in disguise.
- **No product in it.** Do not name a kind of app, a genre or a feature, even if the current project has one. That belongs in the job.
- **No stereotypes.** Age, origin, gender or a disability never explains skill or attitude. Pick those apart from each other.
- **Invented.** Never a real person, and not the user or anyone the project names.

If the user described a need, such as a screen reader, write how the person works with it. Add that a model can only partly imitate this.

## 4. Show, then save

Show one line for each: name, age, pronouns, attitude, depth, blind spot. Let the user change them before you save.

Save to `.test-personas/personas/` in the root of the project. Save to `~/.test-personas/personas/` only if the user wants them in every project. Then say where they are and how to use one: ask for a test "with" their name.
