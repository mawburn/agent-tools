# svg-charts: MVP plan

## Goal

An agent writes a small JSON spec, runs one command, and gets a correct, readable SVG or a clear error. It never edits drawing code, and the tool never writes a wrong or unreadable chart silently.

Source material: `~/.claude/skills/pr-description/` (`STYLE.md` and `examples/make.mjs`). That skill stays unchanged until this tool works.

## Scope

In: eight chart types (bar, paired, stacked, histogram, line, dumbbell, donut, stats), the Forest style in light and dark, click-to-zoom, input validation, text fitting.

Later: flow diagrams, more themes, PNG export, switching `pr-description` over, histogram input that is already binned, a line axis that does not start at zero, better/worse on dumbbell, SVGs pasted inline into HTML.

Constraints:
- Plain Node ES modules, Node 22+, no dependencies.
- The same spec always produces the same bytes, so nothing depends on the machine's locale.
- `skills/svg-charts/` works when copied alone. Nothing in it refers to files outside it. This is how agents without a plugin system use it.

## Command

```sh
node render.mjs chart.json -o chart.svg
node render.mjs --help
```

- Exit 0: written. Exit 1: invalid spec or text that cannot fit. Exit 2: wrong usage or a file that cannot be read or written.
- All validation errors are reported in one run on stderr, each with its path (`data.rows[2].values[1]`), what was expected and what was received.
- The chart is rendered and checked fully before anything is written. On failure it writes nothing and prints `chart.svg not written`, so an old file is not mistaken for a new one.
- Reads UTF-8 with or without a byte-order mark, and UTF-16LE, which Windows PowerShell 5.1 produces.

## Spec

```json
{
  "type": "bar",
  "kicker": "Files",
  "title": "Five files take most of the edits",
  "subtitle": "Changes per file in the past week",
  "source": "git log --since=\"1 week\" main",
  "callout": { "value": "30", "label": "edits to ui/hud.ts" },
  "data": [{ "label": "ui/hud.ts", "value": 30 }]
}
```

`type`, `title`, `source` and `data` are required. `<desc>` is generated from the data.

| Type | `data` | Limits (starting values) |
|---|---|---|
| bar | `[{label, value}]` | 1-20 rows |
| paired | `{series: [2 names], rows: [{label, values: [a, b]}]}` | 1-12 rows |
| stacked | `{series: [names], rows: [{label, values}]}`, each row's sum > 0 | 2-5 series, 1-10 rows |
| histogram | `{values: [numbers], bins?}`; bins and median are computed | 2 or more values, 1-30 bins |
| line | `{x: [labels], series: [{name, values}]}` | 1-2 series, 2-60 points |
| dumbbell | `[{label, before, after}]` | 1-20 rows |
| donut | `[{label, value}]`, each value > 0 | 2-4 parts |
| stats | `[{label, from, to, better: "up" or "down", unit?}]`; change is computed | 1-3 tiles |

If a maximum-count chart is not readable, lower the limit instead of shrinking the text.

**Validation.** Unknown keys are errors that list the valid keys. Values are JSON numbers no larger than 1e15, never strings or null. Negative numbers are allowed only in line and histogram. Each `values` array matches the length of `series` or `x`. Labels are not empty. Characters that XML does not allow are rejected; tabs and newlines become spaces.

**Order and emphasis.** Bar and donut are sorted largest first, with ties in input order, and the largest bar is the focus. Every other type keeps input order. With two series, line and paired take the comparison first and the lead second. The lead is mint.

**Units.** The optional `unit` is a suffix on values, totals and value-axis ticks. For histogram it goes on the x axis and median. Nothing is converted. Stats tiles set their own.

**Numbers.** One number formatter and one percent formatter serve every visible value and `<desc>`:
- At most 3 decimals, with thousands separators. A nonzero value is never shown as 0.
- Shares show `<1%` and `>99%` at the edges, and need not add up to 100.
- A change from 0 shows the absolute change, equal values show "no change", and a nonzero change under 0.5% shows `<1%` with its direction.

## Drawing rules that differ from the original

The original was tuned to its sample data. Tests on copies of it showed that these parts fail on other ordinary data, so do not port them as they are.

| Part | Problem | Rule |
|---|---|---|
| All scales | Maximums are typed in, so larger values leave the card | Computed range that always contains the data; 0-1 when all values are 0 |
| Donut | Slices under about 6% draw backwards and look bigger as they shrink | Flat ends and a 2px gap that shrinks for tiny slices |
| Dumbbell | An increase loses its connector and prints `−-50%` | Connector from the smaller to the larger value; neutral pill with a signed change |
| Stacked | Tiny segments get a negative width and vanish; `100%` is shown when it is not | Gap never exceeds the segment |
| Small values | Marks can disappear | Nonzero always gets at least 2px, zero gets nothing |
| Histogram | Decimal data can land in the wrong bin; equal values break it; highlighted bins are typed in | Round edges, index checked against the edges, one bin when all values are equal, full strength for bins overlapping the middle half of the data |
| Line | End labels print over each other; no rule for the axis | Labels move apart; the axis always includes zero, with the solid line at zero |
| Faint bars | 1.7-2.0:1 contrast in light mode | Lighter fill keeps a full-strength outline |
| Histogram median | Nearly invisible over full-strength bars | Background-colored halo |
| Standalone CSS | Rules match every `svg` on a page | Use `svg:root` |

## Layout of the plugin

```
plugins/svg-charts/
  .claude-plugin/plugin.json
  skills/svg-charts/
    SKILL.md              when to use it, the spec, one example per type
    STYLE.md              ported from the current skill
    scripts/
      render.mjs          CLI: read, validate, render, check, write
      lib/                theme, card, text, scale, format, validate
      charts/             one file per type: its rules and its draw function
  examples/               one spec and rendered SVG per type
  test/                   *.test.mjs and stress specs only
  tools/overlap.mjs       Chrome check, kept out of test/ so `node --test` does not run it
```

`SKILL.md` calls `node "${CLAUDE_SKILL_DIR}/scripts/render.mjs"` and tells agents that do not fill in that variable to use the folder containing `SKILL.md`.

Pi does not read the marketplace. It installs the whole repo as one package, and the root `package.json` points it to `./plugins/*/skills`, so new tools are found without editing it.

## Text fitting

SVG does not wrap text, and fonts differ between systems. On Windows alone, fonts in the same stack differed by up to 24% in width.

- All text goes through `lib/text.mjs`, which escapes it, estimates its width, and wraps or shortens it to the space it is given. File paths are shortened in the middle so the filename survives.
- Widths come from one checked-in table per font stack, using the widest font measured. Wide CJK characters count as 1em, emoji 1.4em, anything else unknown 0.9em. Add about 5%.
- Titles wrap before they reach the callout.
- Before writing, `render.mjs` fails and names the text if estimated boxes overlap or leave the card, or if the output contains `NaN`, `undefined`, `Infinity` or a negative size. This needs no browser, so every user gets it.

## Build order

**Status:** all four steps are done. CI runs the tests on Node 22 and the browser check on Linux, macOS and Windows.

One branch. Each step ends with working, tested code; one commit when the PR is ready.

1. **Bar, end to end, with text fitting.** The CLI, all of `lib/` that bar needs, `charts/bar.mjs`, the Chrome check, `plugin.json` (version 0.1.0), a short `SKILL.md` and the marketplace entry.
   Also done when:
   - The example matches the look of the current reference, and click-to-zoom still works.
   - It renders from a copy of the skill folder in a path with spaces, run from another directory.
   - `claude plugin validate --strict plugins/svg-charts` passes and lists the skill, and the plugin installs into a throwaway `CLAUDE_CONFIG_DIR`. Validation alone is not enough: it passes with a broken or missing `SKILL.md`.
   - A fresh Claude session, given only a plain request with numbers, finds the skill and makes the chart.
2. **Paired.** Bar has no axis or legend, so this adds axis ticks and legends to `lib/`. Also add a percent formatter and pass the whole spec to each chart's `read`, which step 3 needs. After it, `lib/` is settled.
3. **The other six, in parallel.** Stacked, histogram, line, dumbbell, donut, stats. Each touches only `charts/<type>.mjs`, `examples/<type>.*`, `test/<type>.test.mjs` and its one-line registration. Any `lib/` change lands on the main working branch first.
4. **Finish.** Port `STYLE.md` and correct its contrast and theme claims, complete `SKILL.md`, write the README with rendered examples and install steps for Claude Code, Codex, Pi and copying the folder, then repeat the fresh-session check in Claude, Codex and Pi.

Every chart type is done when its geometry test passes, each stress spec renders cleanly or exits 1 with the expected message, the Chrome check passes, and someone has looked at the example in both themes.

## Tests

`node --test "plugins/svg-charts/test/*.test.mjs"`:
- **Geometry, per type.** Read the marks back from the SVG and compare them with hand-written expected values: bar lengths, arc angles, point positions, bin counts that sum to the input. This shows the chart is right, not only unchanged.
- Validation errors, number formatting, escaping, file encodings and palette contrast.
- `examples/*.svg` as the only stored snapshots.
- Stress specs per type: very long labels and titles, one item, the maximum count, zeros, equal values, increases and decreases, a donut slice under 6%, negatives where allowed, huge and tiny numbers, non-Latin text.

`node plugins/svg-charts/tools/overlap.mjs` (needs Chrome or Edge, found through `CHROME` or the usual paths):
- Fails when measured text is wider than the space it was given, leaves the card or overlaps other text, on an XML error, or when no browser is found. Overlap ignores the empty line height around text, or the reference callout fails.
- Writes one screenshot page showing each SVG as an `<img>` in light and in dark.

## Risks

- **Fonts on other systems.** CI measures widths with the fonts on its Linux, macOS and Windows machines. A system with wider fonts could still overflow by a few pixels.
- **Unmeasured scripts.** Some, such as Tamil, are wider than the 0.9em estimate, so long labels can leave the card without an error.
- **Versions.** Installed users only get an update when the plugin's version changes. The repo README needs the rule: a change to shipped files bumps the version.

## Success criteria

- All eight types render from JSON with no code edits.
- Every stress spec renders cleanly or fails with a clear message.
- Light and dark both readable; each example under 30 KB.
- Installs from this marketplace in Claude Code and Codex, and as a package in Pi.

## License

MIT: full text in the root `LICENSE` and in a copy inside the skill folder, and named in `plugin.json` and the `SKILL.md` frontmatter so an installed or copied skill still carries it.
