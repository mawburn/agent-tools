// The Forest style: colors, type and the CSS every chart carries. Dark by default, light when the viewer is.

// Roles. Words and numbers use only ink, ink2, or bg inside a filled segment.
//   bg, bg2: card gradient. out: behind the card when it is opened on its own.
//   ink: titles, values. ink2: labels, subtitles, sources. ink3: minor marks.
//   mint: lead series, "after", better. sky: comparison, "main", "before".
//   purple: callout bar, worse, extra category. gold: extra category, end of the bar gradient. pale: extra category only.
// Mint and gold look alike to many color-blind viewers, and so do sky and purple, so compared things never share a pair.
export const COLORS = {
  dark: {
    bg: '#0a1710', bg2: '#050d08', out: '#020503', ink: '#f4fbf1', ink2: '#c3d6c0', ink3: '#86a085',
    line: 'rgb(244 251 241/.18)', hair: 'rgb(244 251 241/.08)',
    mint: '#9cf0a4', gold: '#f5d76e', sky: '#5cc8ff', purple: '#b57bff', pale: '#e9f5c0',
  },
  light: {
    bg: '#f6faf3', bg2: '#e8f0e3', out: '#d9e3d3', ink: '#0f1f15', ink2: '#46584a', ink3: '#657868',
    line: 'rgb(15 31 21/.16)', hair: 'rgb(15 31 21/.07)',
    mint: '#17803f', gold: '#8a6800', sky: '#1a6fae', purple: '#6a2fd0', pale: '#2b3a30',
  },
}

export type Color = keyof typeof COLORS.dark

const FONTS = {
  serif: '"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif',
  mono: 'ui-monospace,"Cascadia Mono","SF Mono",Menlo,Consolas,monospace',
  sans: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
}

interface TypeStyle {
  font: keyof typeof FONTS
  size: number
  weight: number
  spacing: number
  fill: Color
}

// The class names are the style names text is measured with, so the CSS and the width estimate cannot drift apart.
export const TYPE = {
  kick: { font: 'mono', size: 11, weight: 600, spacing: 0.12, fill: 'ink2' },
  title: { font: 'serif', size: 23, weight: 600, spacing: -0.01, fill: 'ink' },
  sub: { font: 'sans', size: 13.5, weight: 400, spacing: 0, fill: 'ink2' },
  lab: { font: 'mono', size: 11, weight: 400, spacing: 0, fill: 'ink2' },
  li: { font: 'mono', size: 12.5, weight: 400, spacing: 0, fill: 'ink' },
  num: { font: 'serif', size: 15, weight: 600, spacing: 0, fill: 'ink' },
  call: { font: 'serif', size: 36, weight: 600, spacing: -0.02, fill: 'ink' },
  big: { font: 'serif', size: 38, weight: 600, spacing: -0.02, fill: 'ink' },
  row: { font: 'sans', size: 12.5, weight: 400, spacing: 0, fill: 'ink' },
  key: { font: 'mono', size: 11, weight: 400, spacing: 0, fill: 'ink' },
  pill: { font: 'mono', size: 12, weight: 600, spacing: 0, fill: 'ink' },
  seg: { font: 'sans', size: 12.5, weight: 600, spacing: 0, fill: 'bg' },
} satisfies Record<string, TypeStyle>

export type Style = keyof typeof TYPE

const vars = (colors: Record<Color, string>) => Object.entries(colors).map(([name, value]) => `--${name}:${value}`).join(';')

const typeRule = ([name, t]: [string, TypeStyle]) =>
  `.${name}{font-family:${FONTS[t.font]};font-size:${t.size}px;font-weight:${t.weight};letter-spacing:${t.spacing}em;fill:var(--${t.fill})}`

// Rules on the root use svg:root so that they never reach another svg on the same page.
export const CSS = `svg:root{${vars(COLORS.dark)}}
@media (prefers-color-scheme:light){svg:root{${vars(COLORS.light)}}}
text{font-family:${FONTS.sans};font-variant-numeric:tabular-nums;fill:var(--ink)}
${Object.entries(TYPE).map(typeRule).join('\n')}
.s0{stop-color:var(--bg)}.s1{stop-color:var(--bg2)}.callout{fill:var(--purple)}
.card{fill:url(#card);stroke:var(--line)}.hair{stroke:var(--line);fill:none}.track{fill:var(--hair)}
@media (min-width:760px){svg:root{position:absolute;inset:0;margin:auto;background:var(--out)}}
`
