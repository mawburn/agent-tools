# Forest style

What every chart looks like and why. The renderer applies all of this; read it before changing the code in `scripts/`.

Priorities, in order: **readable and clear, then small, then good-looking.** Charts are static: no animation. Gradients and glow are fine where they never cost clarity.

## Card

- 720 wide, height fitted to the content, with rounded corners and a vertical gradient from `bg` to `bg2`. The card draws its own background, because an SVG follows the system theme, which can differ from the theme of the page around it.
- From top to bottom: kicker, title, subtitle, chart, hairline, source line. The legend shares the source line, or gets its own lines when it is long.
- The callout sits at the top right: a short purple bar, a large number, and a label. The title wraps before it reaches the callout.
- Fonts: serif for titles and main numbers; mono for kickers, most labels and sources; system sans for the rest. No web fonts.
- Every SVG has a `<title>`, and a `<desc>` that states the data in words.
- Opened on its own, the card is centered, and each click zooms a step: 1.5x, 2x, 3x, 4x, then back. This is CSS only, because GitHub blocks scripts in raw SVGs. It never applies inside an `<img>`.

## Color

| Name | Dark | Light | Use |
|---|---|---|---|
| bg / bg2 | `#0a1710` / `#050d08` | `#f6faf3` / `#e8f0e3` | card gradient |
| out | `#020503` | `#d9e3d3` | behind the card when it is opened on its own |
| ink | `#f4fbf1` | `#0f1f15` | titles, values |
| ink2 | `#c3d6c0` | `#46584a` | labels, subtitles, sources |
| ink3 | `#86a085` | `#657868` | minor marks |
| mint | `#9cf0a4` | `#17803f` | lead series, "after", better |
| gold | `#f5d76e` | `#8a6800` | extra category, end of the bar gradient |
| sky | `#5cc8ff` | `#1a6fae` | comparison: "main", "before" |
| purple | `#b57bff` | `#6a2fd0` | callout bar, worse, extra category |
| pale | `#e9f5c0` | `#2b3a30` | extra category only |

- **Words and numbers are never in a palette color.** They are `ink` or `ink2`, or the card color inside a filled segment. Palette colors go on marks and on the ▲▼ arrows.
- Contrast against the card is at least 14:1 for `ink`, 6:1 for `ink2` and 4:1 for full-strength marks, in both themes. The tests check these floors.
- A lighter mark is a faint fill with a full-strength outline. The fill alone is too faint in light mode.
- Mint and gold look alike to many color-blind viewers, and so do sky and purple. Compared things go on opposite sides of that split: lead against comparison is mint and sky, better against worse is mint and purple. Categories run mint, purple, gold, sky, pale, so that neighbors always differ.
- Meaning never rests on color alone. Words ("better", "worse"), shapes (a ring for before, a dot for after) and arrows carry it too.
- The point of the chart is at full strength and the rest is lighter. Only the focus glows.

## Scales and labels

- Bars and axes include zero. Gridlines are dashed hairlines, and the zero line is solid.
- Scales come from the data. A value that is not zero is always visible, and zero draws nothing.
- Values are labeled directly where there is room.
- If a chart with the most rows allowed is not readable, lower the limit. Do not shrink the text.
- Look at every changed chart in both themes. `tools/overlap.mjs` in the repository checks text sizes in a browser and makes a page of screenshots.
