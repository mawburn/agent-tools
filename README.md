# agent-tools

Tools that coding agents run: scripts that do the work, each with a short instruction file that says when to use them. They work in Claude Code, Codex, Pi and any other agent that reads skills.

Each tool is a self-contained plugin under `plugins/`.

| Tool | |
|---|---|
| [svg-charts](plugins/svg-charts) | Turns a small JSON spec into a readable SVG chart, light and dark |

[![Bar chart](plugins/svg-charts/examples/bar.svg)](plugins/svg-charts)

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

**Any other agent:** copy `plugins/svg-charts/plugin/skills/svg-charts/` into its skills folder. The folder works on its own.

## Development

Each tool's README says how to test it. Only `plugin/` is installed. A change there needs a higher `version` in its `plugin.json`. Without it, Claude Code users do not get the update, and Codex users may get it under the old number.

Keep `skills/<name>/` inside `plugin/`, even though the name repeats. Codex loads no skill, and gives no error, when `SKILL.md` is anywhere else.

## License

[MIT](LICENSE)
