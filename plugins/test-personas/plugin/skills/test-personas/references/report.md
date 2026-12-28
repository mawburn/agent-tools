# Bug list and report

Fill in the parts in `<...>`. Leave out a section that would be empty, except the last two of the report.

## `BUGS.md`

Written by the bug checker. Merge notes about the same fault into one row. Drop nothing: a bug that did not happen again stays, with its verdict.

```md
# Bugs

<product and version>. Checked <date>.

| | What happens | How to make it happen | Seen by | Verdict | Checked by |
|---|---|---|---|---|---|
| B1 | <one or two sentences> | <shortest steps> | dana 7, kenji 2 | Confirmed | Replay |
```

Sort by severity, under the headings Blocker, Major, Minor and Cosmetic. Severity is the checker's own view, not the testers'.

| Verdict | |
|---|---|
| Confirmed | It happened again |
| Not reproduced | It did not, after an honest try. Say what was tried |
| Intended | It works as designed. Say where that is written. If it still misled the tester, say so |

## `REPORT.md`

```md
# <Product>: tested by <n> personas

<Version>, <date>. <What they were hired to do, in a sentence.>

| Tester | Attitude | Depth | Played by | Actions | Score |
|---|---|---|---|---|---|
| [Dana](testers/dana/notes.md) | Blunt | skim | Sonnet, medium | 18 | 6 / 10 |

## In short

<Three to five findings, the most harmful first. Each says what happens, to whom, and links to its bug.>

## Bugs

<Counts by severity and verdict, then the blockers and majors in one line each. The rest are in [BUGS.md](BUGS.md).>

## What works

<What testers praised, above all what more than one did.>

## Where they got lost

<Confusion, missing help and wording, in the order a new user would meet it. Quote the screen.>

## Where they disagree

<And what in their persona may explain it.>

## In their words

<One or two short quotes from each interview. Answers to the user's own questions in full, unchanged.>

## What was not tested

<Screens nobody reached or nobody looked at as a picture, inputs that did not work, sound, animation, other devices.>

## How far to trust this

- The testers are AI models playing invented people. They can miss what a person sees at a glance, and notice things that a person would not.
- Differences between them can come from the persona, the model or chance. One run each cannot tell which.
- <Who had help and what it was. Who was replaced by a new agent. Anything the lead said that may have steered them.>
- Cost: <time, tokens and actions, for each tester and the checker>.
```
