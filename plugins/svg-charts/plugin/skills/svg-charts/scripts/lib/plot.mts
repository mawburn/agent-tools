// Parts that several chart types share: axes, axis labels and label columns.
import type { Context, Fail } from './card.mts'
import { number } from './format.mts'
import { r1, type Axis } from './scale.mts'
import { isPath, shorten, width } from './text.mts'
import type { Color, Style } from './theme.mts'

const LABEL_MAX = 140

export const gradient = (id: string, from: Color, to: Color) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--${from})"/><stop offset="1" style="stop-color:var(--${to})"/></linearGradient>`

// `data` errors rather than unreadable ticks: number() shows at most 3 decimals.
function tickLabels({ ticks, step }: Axis, unit: string | undefined, fail: Fail) {
  if (step < 0.001) fail('data: the values are too small to label an axis; use a smaller unit')
  const labels = ticks.map((tick) => number(tick, unit))
  if (labels.some((label) => width(label, 'lab') > LABEL_MAX)) {
    fail('data: the values are too wide for the axis; use a shorter unit or a larger one (thousands, millions)')
  }
  return labels
}

// A value axis up the left side with its gridlines. `axis` comes from scale.mts axis(). The plot runs from x0 to right;
// y(value) gives a vertical position.
export function yAxis(axis: Axis, { top, bottom, left, right, unit, text, fail }: Context & { bottom: number }) {
  const labels = tickLabels(axis, unit, fail)
  const space = Math.ceil(Math.max(...labels.map((label) => width(label, 'lab'))))
  const x0 = left + space + 10
  const y = (value: number) => r1(bottom - axis.at(value) * (bottom - top))
  const svg = axis.ticks.map((tick, i) => {
    const line = `<path class="hair" d="M${x0} ${r1(y(tick) + 0.5)}H${right}"${tick === 0 ? '' : ' stroke-dasharray="2 5"'}/>`
    return line + text(labels[i], { style: 'lab', x: x0 - 10, y: r1(y(tick) + 4), anchor: 'end', max: space, name: 'axis tick' })
  })
  return { svg: svg.join('\n'), x0, y }
}

// A value axis along the bottom: gridlines from top to bottom, labels under them. The plot runs from x0 to x1.
export function xAxis(axis: Axis, { top, bottom, x0, x1, left, right, unit, text, fail }: Context & { bottom: number; x0: number; x1: number }) {
  const labels = tickLabels(axis, unit, fail)
  const x = (value: number) => r1(x0 + axis.at(value) * (x1 - x0))
  const lines = axis.ticks.map((tick) => `<path class="hair" d="M${r1(x(tick) + 0.5)} ${top}V${bottom}"${tick === 0 ? '' : ' stroke-dasharray="2 5"'}/>`)
  const names = axis.ticks.map((tick, i) => ({ x: x(tick), label: labels[i] }))
  return { svg: lines.join('\n') + xLabels(names, { y: bottom + 18, left, right, text, name: 'axis tick' }), x }
}

// Labels centred under their positions. When they do not all fit, every second, third... one is shown.
export function xLabels(
  items: { x: number; label: string }[],
  { y, left, right, text, name }: Pick<Context, 'left' | 'right' | 'text'> & { y: number; name: string },
) {
  const placed = items.map(({ x, label }) => {
    const short = shorten(label, 'lab', LABEL_MAX)
    const w = width(short, 'lab')
    return { short, w, x: Math.min(Math.max(x, left + w / 2), right - w / 2) }
  })
  let every = 1
  let kept = placed
  while (kept.some((a, i) => i > 0 && a.x - a.w / 2 < kept[i - 1].x + kept[i - 1].w / 2 + 8)) {
    every++
    kept = placed.filter((_, i) => i % every === 0)
  }
  return kept.map((p) => text(p.short, { style: 'lab', x: r1(p.x), y, anchor: 'middle', max: Math.ceil(p.w), name })).join('')
}

// A label from the spec and its place there.
interface Label {
  path: string
  label: string
}

// Two different labels must not turn into the same one: the chart would be ambiguous.
export function refuseLookalikes(items: Label[], shown: string[], fail: Fail) {
  const seen = new Map<string, Label>()
  items.forEach((item, i) => {
    const other = seen.get(shown[i])
    if (other && other.label !== item.label) {
      // A path keeps both ends when shortened; other text keeps only its start.
      const advice = isPath(item.label) ? 'make them differ near the start or the end' : 'make them differ near the start, or shorten them'
      fail(`${other.path} and ${item.path}: both shorten to ${JSON.stringify(shown[i])}; ${advice}`)
    }
    seen.set(shown[i], item)
  })
}

// Shortens a column of labels to one width.
export function shortenAll(items: Label[], style: Style, max: number, fail: Fail) {
  const shown = items.map(({ label }) => shorten(label, style, max))
  refuseLookalikes(items, shown, fail)
  return shown
}
