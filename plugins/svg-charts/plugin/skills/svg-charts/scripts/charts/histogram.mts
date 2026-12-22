// Counts of raw values in bins with round edges. Bins that reach into the middle half of the data are full strength,
// the rest print lighter, and a dashed line marks the median.
import type { Context, Plot } from '../lib/card.mts'
import { number } from '../lib/format.mts'
import { xLabels, yAxis } from '../lib/plot.mts'
import { axis, r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Checked, Validator } from '../lib/validate.mts'

const HEIGHT = 150
const MAX_BINS = 30
const EDGE_MAX = 140

interface Data {
  values: number[]
  bins?: number
}

export function read(data: unknown, v: Validator): Checked<Data> {
  const d = v.object(data, 'data', ['values', 'bins'])
  if (!d) return
  return {
    values: v.list(d.values, 'data.values', 2, Infinity, 'numbers')?.map((n, i) => v.number(n, `data.values[${i}]`)),
    bins: d.bins === undefined ? undefined : v.integer(d.bins, 'data.bins', 1, MAX_BINS),
  }
}

// Dividing by a power of ten, rather than multiplying by a fraction, gives the same number as the decimal typed in the
// spec: 3 / 10 is 0.3, 3 * 0.1 is not.
const edgeAt = (k: number, m: number, e: number) => (e < 0 ? (k * m) / 10 ** -e : k * m * 10 ** e)

type Bins = { edges: number[]; step: number; problem?: undefined } | { problem: string }

// Bin edges with steps of 1, 2 or 5 times a power of ten, or the reason there are none.
function binEdges(min: number, max: number, target: number): Bins {
  const range = max - min
  let m = 1
  let e: number
  if (range) {
    const raw = range / target
    e = Math.floor(Math.log10(raw))
    m = [1, 2, 5, 10].find((s) => s >= (raw / 10 ** e) * (1 - 1e-9)) ?? 10
  } else {
    // One value: a bin of its own order of magnitude, never finer than a label can show.
    e = min ? Math.max(-3, Math.floor(Math.log10(Math.abs(min)))) : 0
  }
  for (;;) {
    if (m === 10) {
      m = 1
      e++
    }
    const step = edgeAt(1, m, e)
    if (!(step >= 0.001)) return { problem: 'are too close together to label the bins; use a smaller unit' }
    // Beyond this, neighbouring edges are no longer different numbers.
    if (Math.max(Math.abs(min), Math.abs(max)) / step > 1e12) {
      return { problem: 'differ by too little for their size; subtract a common base from them' }
    }
    let from = Math.floor(min / step)
    while (edgeAt(from, m, e) > min) from--
    while (edgeAt(from + 1, m, e) <= min) from++
    let to = Math.max(from + 1, Math.ceil(max / step))
    while (edgeAt(to, m, e) < max) to++
    while (to > from + 1 && edgeAt(to - 1, m, e) >= max) to--
    if (to - from <= MAX_BINS) return { step, edges: Array.from({ length: to - from + 1 }, (_, i) => edgeAt(from + i, m, e) + 0) }
    m = m === 1 ? 2 : m === 2 ? 5 : 10
  }
}

// Each value's index is worked out and then checked against the edges themselves, so that rounding cannot move it.
function count(values: Float64Array, edges: number[], step: number) {
  const counts = new Array<number>(edges.length - 1).fill(0)
  const last = counts.length - 1
  for (const value of values) {
    let i = Math.min(last, Math.max(0, Math.floor((value - edges[0]) / step)))
    while (i > 0 && value < edges[i]) i--
    while (i < last && value >= edges[i + 1]) i++
    counts[i]++
  }
  return counts
}

// Between the two nearest values of a sorted list; p is from 0 to 1.
function quantile(sorted: Float64Array, p: number) {
  const at = (sorted.length - 1) * p
  const low = sorted[Math.floor(at)]
  return low + (sorted[Math.ceil(at)] - low) * (at - Math.floor(at))
}

export function draw({ values, bins }: Data, { unit, top, left, right, text, fail }: Context): Plot {
  // Sorted once for the extremes and quantiles; spreading a long list into Math.min would overflow the stack.
  const sorted = Float64Array.from(values).sort()
  const nothing = { body: '', bottom: top, desc: '', defs: '' }
  // Sturges' rule: 10 bins for a few hundred values, 18 for a hundred thousand.
  const target = bins ?? Math.min(MAX_BINS, Math.ceil(Math.log2(sorted.length)) + 1)
  const found = binEdges(sorted[0], sorted.at(-1)!, target)
  if (found.problem !== undefined) {
    fail(`data.values: the values ${found.problem}`)
    return nothing
  }
  const { edges, step } = found

  const names = edges.map((edge) => number(edge, unit))
  if (names.some((name) => width(name, 'lab') > EDGE_MAX)) {
    fail('data: the values are too wide for the axis; use a shorter unit or a larger one (thousands, millions)')
    return nothing
  }

  const counts = count(sorted, edges, step)
  const [q1, median, q3] = [0.25, 0.5, 0.75].map((p) => quantile(sorted, p))
  const bottom = top + HEIGHT
  const scale = axis(counts, { whole: true })
  const y = yAxis(scale, { top, bottom, left, right, text, fail })
  const span = right - y.x0
  const lo = edges[0]
  const x = (value: number) => r1(y.x0 + ((value - lo) / (edges.at(-1)! - lo)) * span)

  const slot = span / counts.length
  const gap = Math.min(3, slot * 0.15)
  const w = r1(slot - 2 * gap)
  const bars = counts.map((n, i) => {
    if (!n) return ''
    const h = Math.max(2, r1(bottom - y.y(n)))
    const full = edges[i] <= q3 && (edges[i + 1] > q1 || i === counts.length - 1)
    // A lighter bar keeps a full-strength outline, inset by half of it so that it paints exactly the bar's size.
    const inset = full ? 0 : 0.5
    const style = full ? '' : ' fill-opacity=".4" style="fill:var(--mint);stroke:var(--mint)"'
    return `<rect class="bin" x="${r1(y.x0 + i * slot + gap + inset)}" y="${r1(bottom - h + inset)}" width="${r1(w - 2 * inset)}" height="${r1(h - 2 * inset)}" rx="${r1(Math.min(5, h / 2, w / 2) - inset)}"${style || ' style="fill:var(--mint)"'}/>`
  })

  const ticks = xLabels(edges.map((edge, i) => ({ x: x(edge), label: names[i] })), { y: bottom + 20, left, right, text, name: 'bin edge' })
  if (ticks.split('</text>').length < 3) fail('data: the values are too wide to label both ends of a bin; use a shorter unit or a larger one (thousands, millions)')

  // The label sits above the plot, where no bar can reach it, on whichever side of the line has room.
  const mx = x(median)
  const label = `median ${number(median, unit)}`
  const space = Math.ceil(width(label, 'key'))
  const after = mx + 8 + space <= right
  const line = `M${mx} ${top - 15}V${bottom}`

  const shown = counts.map((n, i) => `${names[i]} to ${names[i + 1]}: ${number(n)}`)
  return {
    body: [
      y.svg,
      bars.join(''),
      ticks,
      `<path d="${line}" fill="none" style="stroke:var(--bg)" stroke-width="5"/>`,
      `<path class="median" d="${line}" fill="none" style="stroke:var(--ink)" stroke-width="1.5" stroke-dasharray="3 4"/>`,
      text(label, { style: 'key', x: r1(after ? mx + 8 : mx - 8), y: top - 7, anchor: after ? 'start' : 'end', max: space, name: 'median' }),
    ].join('\n'),
    bottom: bottom + 30,
    desc: `${number(values.length)} values, counted by bin: ${shown.join(', ')}; median ${number(median, unit)}`,
    defs: '',
  }
}
