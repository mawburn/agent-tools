# Agent Tools

My little collection of plugins for AI agents. They install in Claude Code, Codex, Pi and any agent that reads skills. Take only the ones you want.

- [test-personas](#test-personas): invented QA testers try your product
- [svg-charts](#svg-charts): readable charts from a few numbers
- [Pi and other agents](#pi-and-other-agents)
- [Development](#development)

## test-personas

Invented QA testers use your app, command-line tool or docs as strangers. Each has their own attitude and habits. You get one report with every bug replayed, and you can ask the testers questions afterward.

![A test starts with the testers Rowan and Odell. Claude fixes a typo while they work, then reports what they found. Rowan explains why they tried a pickup date in the past, what to fix first, and why they would not lend their own tools through it yet.](plugins/test-personas/demo.svg)

**Claude Code**

```sh
claude plugin marketplace add mawburn/agent-tools
claude plugin install test-personas@agent-tools
```

**Codex** can make testers. Running a test there has not been tried.

```sh
codex plugin marketplace add mawburn/agent-tools
codex plugin add test-personas@agent-tools
```

[Commands, settings and costs](plugins/test-personas)

## svg-charts

Ask your agent for a chart and get an SVG that is easy to read and follows the reader's light or dark theme. There are eight kinds, from bars and lines to donuts and stat tiles. It needs Node 22.18 or later.

![Bar chart](plugins/svg-charts/examples/bar.svg)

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

[See every chart and how it works](plugins/svg-charts)

## Pi and other agents

Pi installs all the tools at once:

```sh
pi install git:github.com/mawburn/agent-tools
```

For any other agent that reads skills, copy the folders you want into its skills folder:

- test-personas: [`test-personas`](plugins/test-personas/plugin/skills/test-personas) and [`new-persona`](plugins/test-personas/plugin/skills/new-persona)
- svg-charts: [`svg-charts`](plugins/svg-charts/plugin/skills/svg-charts)

## Development

Each tool's README says how to test it. Only `plugin/` is installed. A change there needs a higher `version` in its `plugin.json`. Without it, Claude Code users do not get the update, and Codex users may get it under the old number.

Keep `skills/<name>/` inside `plugin/`, even though the name repeats. Codex loads no skill, and gives no error, when `SKILL.md` is anywhere else.

## License

[MIT](LICENSE)
