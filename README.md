# agent-tools

Tools that coding agents run: scripts that do the work, each with a short instruction file that says when to use them. They work in Claude Code, Codex, Pi and any other agent that reads skills.

Each tool is a self-contained plugin under `plugins/`.

## svg-charts

A small JSON spec in, a readable SVG chart out. Charts follow the viewer's light or dark theme, need no browser or packages to make, and either come out right or fail with a clear message.

Ask your agent for a chart, or run it yourself with Node 22 or later:

```sh
node plugins/svg-charts/skills/svg-charts/scripts/render.mjs plugins/svg-charts/examples/bar.json -o chart.svg
```

[SKILL.md](plugins/svg-charts/skills/svg-charts/SKILL.md) describes the spec, and [examples/](plugins/svg-charts/examples) has one spec per chart.

| | |
|---|---|
| **bar** ![Bar chart](plugins/svg-charts/examples/bar.svg) | **paired** ![Paired bar chart](plugins/svg-charts/examples/paired.svg) |
| **line** ![Line chart](plugins/svg-charts/examples/line.svg) | **dumbbell** ![Dumbbell chart](plugins/svg-charts/examples/dumbbell.svg) |
| **stacked** ![Stacked bar chart](plugins/svg-charts/examples/stacked.svg) | **donut** ![Donut chart](plugins/svg-charts/examples/donut.svg) |
| **histogram** ![Histogram](plugins/svg-charts/examples/histogram.svg) | **stats** ![Stat tiles](plugins/svg-charts/examples/stats.svg) |

## Install

**Claude Code**

```sh
claude plugin marketplace add mawburn/agent-tools
claude plugin install svg-charts@agent-tools
```

**Codex**

```sh
codex plugin marketplace add mawburn/agent-tools
codex plugin add svg-charts@agent-tools
```

**Pi** installs every tool in this repo as one package:

```sh
pi install git:github.com/mawburn/agent-tools
```

**Any other agent:** copy `plugins/svg-charts/skills/svg-charts/` into its skills folder. The folder works on its own.

## Development

```sh
node --test "plugins/svg-charts/test/*.test.mjs"
node plugins/svg-charts/tools/overlap.mjs
```

The second command measures the text of every example and stress chart in Chrome or Edge, and writes a page of screenshots to look at.

- After changing how a chart is drawn, render its example again. The tests compare the examples byte for byte.
- A change to files that users install needs a higher `version` in the plugin's `plugin.json`. Without it, installed copies do not update.
- [STYLE.md](plugins/svg-charts/skills/svg-charts/STYLE.md) holds the design rules, and [planning-docs/svg-charts.md](planning-docs/svg-charts.md) the full specification.

## License

[MIT](LICENSE)
