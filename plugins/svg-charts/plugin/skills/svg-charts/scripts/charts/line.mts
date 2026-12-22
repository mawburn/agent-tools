// One or two lines over an ordered axis. The lead is mint, thick and glowing over a soft area; each line is named at its end.
import type { Context, Plot } from '../lib/card.mts'
import { number } from '../lib/format.mts'
import { shortenAll, xLabels, yAxis } from '../lib/plot.mts'
import { axis, r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Checked, Validator } from '../lib/validate.mts'

const PLOT_HEIGHT = 154
const PLOT_MIN = 240
const NAME_MAX = 140
// The first and last points stay this far inside the ends of the gridlines.
const INSET = 10
// From the last point to the names: room for the dot and for the connector of a label that had to move.
const LABEL_X = 18
// Between the centres of two end labels.
const APART = 18

interface Data {
  x: string[]
  series: { path: string; name: string; values: number[] }[]
}

export function read(data: unknown, v: Validator): Checked<Data> {
  const object = v.object(data, 'data', ['x', 'series'])
  if (!object) return
  const x = v.list(object.x, 'data.x', 2, 60, 'labels')?.map((label, i) => v.text(label, `data.x[${i}]`))
  const series = v.list(object.series, 'data.series', 1, 2, 'series')?.map((item, i) => {
    const path = `data.series[${i}]`
    const one = v.object(item, path, ['name', 'values'])
    if (!one) return
    const { values } = one
    if (!Array.isArray(values)) v.fail(`${path}.values`, 'an array of numbers', values)
    else if (x && values.length !== x.length) v.fail(`${path}.values`, `an array of ${x.length}, one per x label`, values)
    return {
      path,
      name: v.text(one.name, `${path}.name`),
      values: Array.isArray(values) ? values.map((n, j) => v.number(n, `${path}.values[${j}]`)) : [],
    }
  })
  const names = series?.map((one) => one?.name)
  if (names?.length === 2 && names[0] !== undefined && names[0] === names[1]) {
    v.fail('data.series[1].name', 'a name that differs from the first', names[1])
  }
  return { x, series }
}

// Moves two label centres apart around their middle, then back between the limits. The first stays above the second.
function separate(ys: number[], min: number, max: number) {
  if (ys.length < 2 || ys[1] - ys[0] >= APART) return ys
  const first = Math.min(Math.max((ys[0] + ys[1] - APART) / 2, min), max - APART)
  return [r1(first), r1(first + APART)]
}

export function draw(data: Data, { unit, top, left, right, text, fail }: Context): Plot {
  const bottom = top + PLOT_HEIGHT
  const values = data.series.flatMap((one) => one.values)

  const names = shortenAll(data.series.map((one) => ({ path: `${one.path}.name`, label: one.name })), 'row', NAME_MAX, fail)
  const series = data.series.map((one, i) => ({
    ...one,
    short: names[i],
    amount: number(one.values.at(-1)!, unit),
    lead: i === data.series.length - 1,
    color: i === data.series.length - 1 ? 'mint' : 'sky',
  }))

  const nameSpace = Math.ceil(Math.max(...series.map((one) => width(one.short, 'row'))))
  const amountSpace = Math.ceil(Math.max(...series.map((one) => width(one.amount, 'num'))))
  const end = right - amountSpace - 8 - nameSpace - LABEL_X
  const scale = axis(values)
  const grid = yAxis(scale, { top, bottom, left, right: end + 8, unit, text, fail })
  const start = grid.x0 + INSET
  if (end - start < PLOT_MIN) {
    fail('data: the values are too wide to leave room for the lines; use a shorter unit or a larger one (thousands, millions)')
  }

  const x = data.x.map((_, i) => r1(start + (i * (end - start)) / (data.x.length - 1)))
  const zero = grid.y(0)
  const lines = series.map((one) => ({ ...one, ys: one.values.map(grid.y) }))
  const points = (one: (typeof lines)[number]) => one.ys.map((y, i) => `${x[i]},${y}`).join(' ')

  const lead = lines.at(-1)!
  const area = `<path d="M${x[0]},${zero} L${points(lead)} L${x.at(-1)},${zero}Z" fill="url(#la)"/>`
  const strokes = lines.map((one) =>
    `<polyline points="${points(one)}" fill="none" style="stroke:var(--${one.color})" stroke-width="${one.lead ? 3 : 2}" stroke-linejoin="round" stroke-linecap="round"${one.lead ? ' filter="url(#gl)"' : ''}/>`)
  const dots = lines.map((one) =>
    `<circle cx="${x.at(-1)}" cy="${one.ys.at(-1)}" r="5" style="fill:var(--${one.color});stroke:var(--bg)" stroke-width="2.5"/>`)

  // Top to bottom by where the lines end, so that moved labels never swap places.
  const ordered = lines.toSorted((a, b) => a.ys.at(-1)! - b.ys.at(-1)!)
  const centres = separate(ordered.map((one) => one.ys.at(-1)!), top, bottom)
  const ends = ordered.map((one, i) => {
    const dot = one.ys.at(-1)!
    const y = centres[i]
    // A moved label is no longer level with its dot, so a stroke in the line's colour joins them.
    const connector = y === dot ? '' : `<path d="M${r1(end + 6)} ${dot}L${r1(end + LABEL_X - 3)} ${y}" fill="none" style="stroke:var(--${one.color})" stroke-width="1.5" stroke-linecap="round"/>`
    return [
      connector,
      text(one.short, { style: 'row', x: r1(end + LABEL_X), y: r1(y + 5), max: nameSpace, name: `${one.path}.name` }),
      text(one.amount, { style: 'num', x: right, y: r1(y + 5), anchor: 'end', max: amountSpace, name: `${one.path}.values` }),
    ].join('')
  })

  const ticks = shortenAll(data.x.map((label, i) => ({ path: `data.x[${i}]`, label })), 'lab', 140, fail)
  const labels = xLabels(ticks.map((label, i) => ({ x: x[i], label })), { y: bottom + 20, left, right, text, name: 'data.x' })

  // The area fades towards the zero line from either side. Both regions are in chart coordinates: a flat line has no
  // height, and a filter or gradient sized by its bounding box would not paint it at all.
  const at = r1((zero - top) / PLOT_HEIGHT * 100) / 100
  const stop = (offset: number, opacity: number) => `<stop offset="${offset}" style="stop-color:var(--mint);stop-opacity:${opacity}"/>`
  const defs =
    `<linearGradient id="la" gradientUnits="userSpaceOnUse" x1="0" y1="${top}" x2="0" y2="${bottom}">${stop(0, at ? 0.24 : 0)}${stop(at, 0)}${stop(1, at < 1 ? 0.24 : 0)}</linearGradient>` +
    `<filter id="gl" filterUnits="userSpaceOnUse" x="0" y="${top - 20}" width="720" height="${PLOT_HEIGHT + 40}"><feDropShadow dx="0" dy="0" stdDeviation="3" style="flood-color:var(--mint);flood-opacity:.5"/></filter>`

  return {
    body: [grid.svg, labels, area, ...strokes, ...dots, ...ends].join('\n'),
    bottom: bottom + 32,
    desc: series.map((one) => `${one.name}: ${data.x.map((label, i) => `${label} ${number(one.values[i], unit)}`).join(', ')}`).join('; '),
    defs,
  }
}
