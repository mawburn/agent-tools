# svg-charts

A small JSON spec in, a readable SVG chart out. Charts follow the viewer's light or dark theme and need no browser or packages to make. A spec that is wrong or cannot fit fails with a clear message.

Ask your agent for a chart, or run it yourself with Node 22.18 or later:

```sh
node plugin/skills/svg-charts/scripts/render.mts examples/bar.json -o chart.svg
```

[SKILL.md](plugin/skills/svg-charts/SKILL.md) describes the spec, and [examples/](examples) has one per chart.

| | |
|---|---|
| **bar** ![Bar chart](examples/bar.svg) | **paired** ![Paired bar chart](examples/paired.svg) |
| **line** ![Line chart](examples/line.svg) | **dumbbell** ![Dumbbell chart](examples/dumbbell.svg) |
| **stacked** ![Stacked bar chart](examples/stacked.svg) | **donut** ![Donut chart](examples/donut.svg) |
| **histogram** ![Histogram](examples/histogram.svg) | **stats** ![Stat tiles](examples/stats.svg) |

Text is measured by estimate. Scripts that were not measured, such as Tamil, can be wider than the estimate, so a long label can leave the card without an error.

## Not supported yet

Flow diagrams, other themes, PNG output, SVGs pasted inline into HTML, histogram input that is already binned, a line axis that does not start at zero, and better or worse on a dumbbell chart.

## Development

The code is TypeScript that Node runs as it is, without a build. Use only syntax that Node can strip: no enums, namespaces or parameter properties.

Run these from this folder, after `npm install` for the type check:

```sh
npm run typecheck
node --test "test/*.test.mts"
node tools/overlap.mts
```

The last command measures the text of every example and stress chart in Chrome or Edge, and writes a page of screenshots to look at.

- After changing how a chart is drawn, render its example again. The tests compare the examples byte for byte. Look at it in both light and dark.
- The skill folder must work when copied alone, so nothing in it refers to a file outside it.
- `claude plugin validate` passes even with a broken `SKILL.md`. Before a release, install the plugin and ask a fresh session for a chart.

## Design rules

Readable and clear comes first, then small, then good-looking. No animation.

- The card draws its own background, because an SVG follows the system theme, which can differ from the page around it.
- **Words and numbers are never in a palette color.** Palette colors go on marks and on the arrows.
- A lighter mark is a faint fill with a full-strength outline. The fill alone is too faint in light mode.
- Mint and gold look alike to many color-blind viewers, and so do sky and purple. Compared things go on opposite sides of that split, and neighboring categories always differ.
- Meaning never rests on color alone. Words, shapes and arrows carry it too.
- Bars and axes include zero. A value that is not zero is always visible, and zero draws nothing.
- If a chart with the most rows allowed is not readable, lower the limit. Do not shrink the text.
