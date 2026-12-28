# What a persona file holds

One file per persona, named after the first name in lower case: `dana.md`.

```md
# <First name> <last name>, <age>, <pronouns>

- **Background:** <years in QA, what they did before, where they are from if it matters>
- **Attitude:** <how they meet a new product: patient, blunt, eager, suspicious...>
- **Habits:** <what they always do, and in what order>
- **Watches for:** <what they notice before others do>
- **Blind spot:** <what they tend to miss or forgive>
- **Depth:** <skim | standard | deep>
```

Add these lines only when they matter:

```md
- **Needs:** <how they use a computer: keyboard only, large text, one hand, a second language...>
- **Model:** <only if it should differ from the settings>
- **Effort:** <only if it should differ from the settings>
```

One or two sentences per line. Only when the user asked for a full page, add one section of up to three short paragraphs: how they work through a day of testing, what wins them over, what makes them give up, how they write a note.

```md
## A bit more

<...>
```

## Depth

| Depth | What they do |
|---|---|
| `skim` | First impression and the main path, once |
| `standard` | The whole job, plus anything that looks odd on the way |
| `deep` | The whole job, then edge cases, odd input, reloads and trying to break it |

Depth is how hard they test. It is separate from how long their file is.
