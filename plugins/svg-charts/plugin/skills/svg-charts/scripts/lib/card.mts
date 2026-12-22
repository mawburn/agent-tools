// The card around every chart: header, callout, source line and zoom. Its height follows its content.
import { createText, esc, isPath, shorten, width, wrap, type Box, type DrawText } from './text.mts'
import { r1 } from './scale.mts'
import { CSS, type Color, type Style } from './theme.mts'
import { readSpec, type Checked, type Spec, type Validator } from './validate.mts'

// Reports a problem that stops the chart from being written.
export type Fail = (message: string) => void

// What a chart draws with: it starts at top, between left and right.
export interface Context {
  unit?: string
  top: number
  left: number
  right: number
  text: DrawText
  fail: Fail
}

interface LegendItem {
  name: string
  color: Color
  ring?: boolean
}

export interface Plot {
  body: string
  bottom: number
  desc: string
  defs: string
  // Drawn by the card at its foot.
  legend?: LegendItem[]
}

// What a chart module exports. Data is what its draw needs.
export interface Chart<Data> {
  // Checks `data` with the validator; spec holds the checked shared keys.
  read(data: unknown, v: Validator, spec: Checked<Spec>): Checked<Data>
  draw(data: Data, context: Context): Plot
}

// Every chart type by name. Each has its own Data, which only its own read and draw see.
export type Charts = Record<string, Chart<unknown>>

type Rendered = { svg: string; errors?: undefined } | { svg?: undefined; errors: string[] }

const W = 720
const PAD = 28
const CALLOUT_MAX = 240
// Characters that sit on the baseline. A callout value with any other may hang into the label, which then moves down.
const SITS_ON_BASELINE = /^[0-9A-IK-PR-Za-fhik-or-xz .,:%+<>=~!?'"×−-]*$/

// Zoom for an SVG opened on its own. GitHub serves raw SVGs with scripts blocked, so it is CSS only: each click follows
// a link to the next #zN, which widens the root a step (centered while it fits the window, top-left once it overflows).
// A hidden 1px mark at the card center (#zN itself) has a scroll margin of half the window, so the jump keeps the middle
// in view. After the last step a click goes back to #. Links never fire inside an <img>, so there the chart is plain.
const Z = [1.5, 2, 3, 4]

function zoomCss(h: number) {
  const steps = Z.map((k, i) => {
    const on = `svg:root:has(#z${i + 1}:target)`
    const tall = Math.round(h * k)
    return `${on}{width:${W * k}px;height:${tall}px;inset:0 0 auto;margin:max(0px,calc((100vh - ${tall}px)/2)) auto 0}${on} .zl0{display:none}${on} .zl${i + 1}{display:inline}`
  })
  return `.zl{display:none;cursor:zoom-in}.zl0{display:inline}.zl${Z.length}{cursor:zoom-out}.zt{scroll-margin:50vh 50vw}${steps.join('')}`
}

function zoom(h: number) {
  const marks = Z.map((_, i) => `<rect class="zt" id="z${i + 1}" x="${W / 2}" y="${h >> 1}" width="1" height="1" fill="none"/>`)
  const links = [...Z, 0].map((_, i) => `<a href="#${i < Z.length ? `z${i + 1}` : ''}" class="zl zl${i}"><rect width="100%" height="100%" fill="#000" fill-opacity="0"/></a>`)
  return marks.join('') + links.join('')
}

const CARD_GRADIENT = '<linearGradient id="card" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s0"/><stop offset="1" class="s1"/></linearGradient>'
const CALLOUT_GLOW = '<filter id="gp" x="-20%" y="-40%" width="140%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="6" style="flood-color:var(--purple);flood-opacity:.45"/></filter>'

// What would make the SVG wrong or unreadable. Needs no browser, so every user gets this check.
export function check(svg: string, boxes: Box[], height: number, input: unknown) {
  const problems: string[] = []
  const label = (box: Box) => `${box.name} (${JSON.stringify(shorten(box.value, 'lab', 200))})`
  boxes.forEach((a, i) => {
    if (a.x1 - a.x0 > a.max + 0.5) problems.push(`${label(a)}: wider than its space`)
    if (a.x0 < 0 || a.x1 > W || a.y0 < 0 || a.y1 > height) problems.push(`${label(a)}: leaves the card`)
    for (const b of boxes.slice(i + 1)) {
      if (a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5) {
        problems.push(`${label(a)}: overlaps ${label(b)}`)
      }
    }
  })
  // These words may appear in text the spec itself contains, and nowhere else.
  const given = JSON.stringify(input)
  const markup = svg.replace(/<(title|desc|text)\b([^>]*)>([^<]*)<\/\1>/g, (_, tag: string, attributes: string, content: string) => {
    for (const [word] of content.matchAll(/NaN|undefined|Infinity/g)) {
      if (!given.includes(word)) problems.push(`output text contains ${word}`)
    }
    return `<${tag}${attributes}></${tag}>`
  })
  for (const [word] of markup.matchAll(/NaN|undefined|Infinity/g)) problems.push(`output markup contains ${word}`)
  for (const [size] of markup.matchAll(/\b(?:width|height|r|rx|ry|font-size|stroke-width)(?:="|:)-[^";}]*/g)) {
    problems.push(`output has a negative size: ${size}`)
  }
  return problems
}

// The legend shares the source line when it is short; otherwise it gets its own lines above the hairline.
function placeLegend(items: LegendItem[] | undefined, plotBottom: number, right: number, text: DrawText) {
  if (!items) return { svg: '', bottom: plotBottom, sourceRight: right }
  const entries = items.map((item) => {
    const name = shorten(item.name, 'lab', 180)
    const space = Math.ceil(width(name, 'lab'))
    return { ...item, name, space, w: 16 + space }
  })
  const entry = ({ name, space, color, ring }: (typeof entries)[number], x: number, y: number) =>
    `<circle cx="${r1(x + 5)}" cy="${y - 4}" r="4.5" style="fill:${ring ? 'none' : `var(--${color})`};stroke:var(--${color})" stroke-width="${ring ? 2 : 0}"/>` +
    text(name, { style: 'lab', x: r1(x + 16), y, max: space, name: 'legend' })
  const total = entries.reduce((sum, { w }) => sum + w + 18, -18)
  const inline = total <= (right - PAD) / 2
  let x = inline ? right - total : PAD
  let y = plotBottom + (inline ? 30 : 16)
  const svg = entries.map((item) => {
    if (!inline && x > PAD && x + item.w > right) {
      x = PAD
      y += 18
    }
    const drawn = entry(item, x, y)
    x += item.w + 18
    return drawn
  })
  return { svg: svg.join(''), bottom: inline ? plotBottom : y + 8, sourceRight: inline ? right - total - 24 : right }
}

interface BlockOptions {
  name: string
  style: Style
  y: number
  leading: number
  max: number
  maxLines: number
}

function layout(spec: Spec, chart: Chart<unknown>, data: unknown): Rendered {
  const errors: string[] = []
  const fail: Fail = (message) => errors.push(message)
  const { boxes, text } = createText()
  const right = W - PAD

  // Wrapped lines from a first baseline; returns the markup and the last baseline.
  function block(value: string, { name, style, y, leading, max, maxLines }: BlockOptions) {
    const lines = wrap(value, style, max, maxLines)
    if (!lines) {
      fail(`${name}: too long to fit in ${maxLines} line${maxLines > 1 ? 's' : ''} of ${Math.floor(max)}px; shorten it`)
      return { svg: '', end: y }
    }
    const svg = lines.map((line, i) => text(line, { style, x: PAD, y: y + i * leading, max, name })).join('\n')
    return { svg, end: y + (lines.length - 1) * leading }
  }

  // The callout is placed first because the header wraps before it reaches it.
  let callout = ''
  let calloutEnd = 0
  let headerRight = right
  if (spec.callout) {
    const { value, label } = spec.callout
    const valueWidth = width(value, 'call')
    if (valueWidth > CALLOUT_MAX) fail(`callout.value: too wide for the callout (${CALLOUT_MAX}px); shorten it`)
    // Wrapping would cut a long path apart, so a path too wide for a line is shortened first.
    const words = label.split(' ').map((word) => (isPath(word) ? shorten(word, 'lab', CALLOUT_MAX) : word))
    const lines = wrap(words.join(' '), 'lab', CALLOUT_MAX, 2) || [shorten(label, 'lab', CALLOUT_MAX)]
    const labelY = SITS_ON_BASELINE.test(value) ? 104 : 108
    const space = Math.max(valueWidth, ...lines.map((line) => width(line, 'lab')), 36)
    headerRight = right - space - 20
    calloutEnd = labelY + (lines.length - 1) * 14
    callout = [
      `<rect class="callout" x="${right - 36}" y="44" width="36" height="4" rx="2" filter="url(#gp)"/>`,
      text(value, { style: 'call', x: right, y: 86, anchor: 'end', max: space, name: 'callout.value' }),
      ...lines.map((line, i) => text(line, { style: 'lab', x: right, y: labelY + i * 14, anchor: 'end', max: space, name: 'callout.label' })),
    ].join('\n')
  }

  const max = headerRight - PAD
  const header: string[] = []
  let headerEnd = 0
  const add = (value: string, options: Omit<BlockOptions, 'max'>) => {
    const { svg, end } = block(value, { max, ...options })
    header.push(svg)
    headerEnd = end
  }
  if (spec.kicker) add(spec.kicker.toUpperCase(), { name: 'kicker', style: 'kick', y: 52, leading: 16, maxLines: 1 })
  add(spec.title, { name: 'title', style: 'title', y: spec.kicker ? 82 : 60, leading: 28, maxLines: 3 })
  if (spec.subtitle) add(spec.subtitle, { name: 'subtitle', style: 'sub', y: headerEnd + 22, leading: 18, maxLines: 3 })

  const top = Math.max(headerEnd, calloutEnd) + 30
  const plot = chart.draw(data, { unit: spec.unit, top, left: PAD, right, text, fail })

  const legend = placeLegend(plot.legend, plot.bottom, right, text)
  const { bottom } = legend
  const source = block(spec.source, { name: 'source', style: 'lab', y: bottom + 30, leading: 16, max: legend.sourceRight - PAD, maxLines: 3 })
  const height = source.end + 22
  if (errors.length) return { errors }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" role="img">
<title>${esc(spec.title)}</title><desc>${esc(plot.desc)}</desc>
<style>
${CSS}${zoomCss(height)}</style>
<defs>${CARD_GRADIENT}${spec.callout ? CALLOUT_GLOW : ''}${plot.defs}</defs>
<rect class="card" x=".5" y=".5" width="${W - 1}" height="${height - 1}" rx="16"/>
${header.join('\n')}
${callout}
${plot.body}
<path class="hair" d="M${PAD} ${bottom + 5.5}H${right}"/>${legend.svg}
${source.svg}
${zoom(height)}
</svg>
`
  const problems = check(svg, boxes, height, [spec, data])
  return problems.length ? { errors: problems } : { svg }
}

// The whole path from a parsed spec to either an SVG or the reasons there is none.
export function render(raw: unknown, charts: Charts): Rendered {
  const { errors, checked } = readSpec(raw, charts)
  return errors ? { errors } : layout(checked.spec, checked.chart, checked.data)
}
