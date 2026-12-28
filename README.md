# agent-tools

Tools that coding agents run. Each has short instruction files that say when and how to use it, and scripts where a script does the work better. They work in Claude Code, Codex, Pi and any other agent that reads skills. Each tool's README says if a part of it needs Claude Code.

Each tool is a self-contained plugin under `plugins/`.

| Tool | |
|---|---|
| [svg-charts](plugins/svg-charts) | Turns a small JSON spec into a readable SVG chart, light and dark |
| [test-personas](plugins/test-personas) | Invented QA testers with different attitudes and depths try your app, command-line tool or docs and report back |

[![Bar chart](plugins/svg-charts/examples/bar.svg)](plugins/svg-charts)

[![A conversation in three steps. A test starts with the testers Rowan and Odell. Claude fixes a typo while they work, and reports what they found. Then Rowan explains why they tried a pickup date in the past, what to fix first, and why they would not lend their own tools through it yet.](plugins/test-personas/demo.svg)](plugins/test-personas)

## Install

Put the name of the tool you want in place of `svg-charts`.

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

**Any other agent:** copy the folders in the tool's `plugin/skills/` into its skills folder. Each one works on its own.

## Development

Each tool's README says how to test it. Only `plugin/` is installed. A change there needs a higher `version` in its `plugin.json`. Without it, Claude Code users do not get the update, and Codex users may get it under the old number.

Keep `skills/<name>/` inside `plugin/`, even though the name repeats. Codex loads no skill, and gives no error, when `SKILL.md` is anywhere else.

## License

[MIT](LICENSE)
