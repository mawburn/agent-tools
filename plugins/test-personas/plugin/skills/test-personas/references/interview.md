# Interviews

Use this right after a test, and whenever the user wants to ask a tester something later.

## Rules

- **One tester at a time, alone.** Never tell one what another said.
- **The user's question goes in word for word.** A reworded question gets a different answer. If the user is still thinking aloud, ask them for the exact question first.
- **Ask once.** Asking again nudges them to change their mind. A follow-up is fine if it asks for more, not for something else.
- **Do not lead.** No "didn't you think that...", no hint of what the checker found.
- Ask a tester only about what they used. "I do not know" is a good answer.
- Pass their answer on unchanged. Put your own view after it, marked as yours.

Save each question and answer in `<run>/testers/<name>/interview.md` with the date.

## Questions after a test

Ask the user's own questions first. If they gave none, ask these in one message:

1. What did you think this was for, and when were you sure?
2. Where did you come closest to giving up?
3. What one thing would you fix first, and what must not be lost?
4. What did you not get to test?

End with: "Answer as yourself, from what you saw. Say so if you are not sure."

## Waking a tester

Look up the agent id in the run's `PLAN.md` and send it the question with `SendMessage`. They remember the whole test.

This works in the session that ran the test, also after reopening it with `claude --resume <session id>`. Claude Code keeps testers for 30 days unless the user changed `cleanupPeriodDays`.

## Bringing a tester back from notes

Use this when waking fails, in another session, or when the test ran with `askLater` off. Start a new agent with the tester's model and effort from `PLAN.md`:

> You are the tester in `<persona file>`. You tested a product some time ago. Read your job here: `<job>`. Then read your own `notes.md` and `interview.md`, and your screenshots if you need them, in `<run>/testers/<name>/`. Open nothing else, and do not use the product. Answer from what is written there, as yourself. If your notes do not cover something, say that you do not remember. The question: `<question>`

Tell the user, with the answer: "Answered from their notes, not from memory."
