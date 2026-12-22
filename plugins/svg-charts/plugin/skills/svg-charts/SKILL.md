---
name: svg-charts
description: Make an SVG chart from numbers, for pull requests, docs, plans and reports. Use when asked for a chart or graph, or when numbers would be clearer drawn - comparing categories, before and after, trends, shares of a whole, distributions, headline stats. Write a small JSON spec and run one command; never hand-write the SVG.
license: MIT
---

# svg-charts

Write a JSON spec, run the renderer, and get a self-contained SVG that follows the viewer's light or dark theme. Needs Node 22.18 or later. An older one fails with `Unknown file extension ".mts"` or `Cannot use import statement outside a module`.

```sh
node "${CLAUDE_SKILL_DIR}/scripts/render.mts" chart.json -o chart.svg
```

If your agent does not fill in `${CLAUDE_SKILL_DIR}`, use the folder that contains this file.

## Pick the type

| Data | `type` | `data` |
|---|---|---|
| Compare categories | `bar` | 1-20 rows of `{ "label", "value" }`, sorted for you |
| Before and after, few categories | `paired` | `{ "series": ["before", "after"], "rows": [{ "label", "values": [3, 2] }] }`, 1-12 rows |
| Before and after, many items, times or sizes | `dumbbell` | 1-20 rows of `{ "label", "before", "after" }`; the change is computed |
| Change over an ordered axis | `line` | `{ "x": ["1", "2"], "series": [{ "name", "values": [3, 2] }] }`, 1-2 series, 2-60 points |
| Parts of a whole, 2 to 4 parts | `donut` | 2-4 rows of `{ "label", "value" }`, each above 0, sorted for you |
| Shares compared across groups, or 5 parts | `stacked` | `{ "series": ["won", "lost"], "rows": [{ "label", "values": [3, 2] }] }`, 2-5 series, 1-10 rows, no row all zeros |
| A distribution | `histogram` | `{ "values": [3, 5, 8] }`, 2 or more raw numbers; optional `"bins"`, 1-30. Bins and median are computed |
| 1 to 3 headline numbers | `stats` | 1-3 rows of `{ "label", "from", "to", "better": "up" or "down", "unit" }`, `unit` optional; the change is computed |

A single changed number needs no chart: write it in the text, such as "2.4 to 1.6 (-33%)".

Values are JSON numbers, not strings. Only `line` and `histogram` take negative ones. With two series, `line` and `paired` take the comparison first (main, before) and the lead second (this branch, after).

## Spec

```json
{
  "type": "paired",
  "kicker": "Balance",
  "title": "Fewer deaths per battle on every stage",
  "subtitle": "Deaths per battle, mean of 200 bot runs",
  "source": "npm run playtest, seeds 1-200",
  "callout": { "value": "-32%", "label": "deaths at stage 2" },
  "data": {
    "series": ["before", "after"],
    "rows": [
      { "label": "stage 1", "values": [2.1, 1.5] },
      { "label": "stage 2", "values": [3.4, 2.3] }
    ]
  }
}
```

| Key | | Meaning |
|---|---|---|
| `type` | required | One of the types above |
| `title` | required | The takeaway ("Fewer deaths on every stage"), not the topic |
| `source` | required | The command, seeds or date range. Write "sample data" for made-up numbers |
| `data` | required | See the table above |
| `kicker` | optional | Short area name above the title |
| `subtitle` | optional | What was measured and how |
| `callout` | optional | `{ "value", "label" }`, both strings: the one number to take away |
| `unit` | optional | Suffix on values, such as `"ms"` or `"%"`. Nothing is converted. For `stats`, set it on each tile |

## When it fails

Exit 1 means an invalid spec or text that cannot fit. Each problem has its path, for example `data[2].value`; text that cannot fit is only checked once the spec is valid. Nothing is written, so an existing file at the output path is the old one. Fix the spec and run it again. Exit 2 means wrong usage or a file that cannot be read or written.

Long labels are shortened to fit (file paths in the middle). Titles, subtitles and sources wrap.
