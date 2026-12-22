// A ring of parts, largest first, with its total in the middle and a table that repeats each part and its share.
import type { Context, Plot } from '../lib/card.mts'
import { number, percent } from '../lib/format.mts'
import { shortenAll } from '../lib/plot.mts'
import { lengths, r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Color, Style } from '../lib/theme.mts'
import type { Checked, Validator } from '../lib/validate.mts'

const COLORS: Color[] = ['mint', 'purple', 'gold', 'sky']
const RADIUS = 74
const STROKE = 20
const HEIGHT = 200
const CENTRE_Y = 98
const GAP = 2
// The shortest arc that can still be seen. A gap takes at most a quarter of its slice, so a slice this much longer
// than the arc keeps it after the gap.
const MIN_ARC = 2
const MIN_SPAN = (MIN_ARC * 4) / 3
// The room inside the ring at the height of the number and of the line under it.
const TOTAL_MAX = 114
const CAPTION_MAX = 104
const TOTAL_STYLES: Style[] = ['big', 'call', 'title', 'num']
const ROW = 38
const BAR_MIN = 60
const BAR_MAX = 120
// The label column is never narrower than LABEL_MIN, and a label is not cut below LABEL_KEPT to make room for values.
const LABEL_MIN = 50
const LABEL_KEPT = 80

interface Row {
  path: string
  label: string
  value: number
}

export function read(data: unknown, v: Validator): Checked<Row[]> {
  return v.list(data, 'data', 2, 4, 'rows')?.map((item, i) => {
    const path = `data[${i}]`
    const row = v.object(item, path, ['label', 'value'])
    return row && {
      path,
      label: v.text(row.label, `${path}.label`),
      value: v.number(row.value, `${path}.value`, { positive: true }),
    }
  })
}

// Each slice's share of the circumference. One too short to see is lengthened at the expense of the largest, so the
// others stay proportional and the ring still closes.
function spans(shares: number[]) {
  const around = 2 * Math.PI * RADIUS
  const rest = shares.slice(1).map((share) => Math.max(MIN_SPAN, share * around))
  return [around - rest.reduce((sum, span) => sum + span, 0), ...rest]
}

function ring(shares: number[], cx: number, cy: number) {
  const point = (length: number) => {
    const angle = length / RADIUS - Math.PI / 2
    const round = (n: number) => Math.round(n * 100) / 100
    return `${round(cx + RADIUS * Math.cos(angle))},${round(cy + RADIUS * Math.sin(angle))}`
  }
  let from = 0
  return spans(shares).map((span, i) => {
    const gap = Math.min(GAP, span / 4)
    const large = span - gap > Math.PI * RADIUS ? 1 : 0
    const path = `<path d="M${point(from + gap / 2)} A${RADIUS} ${RADIUS} 0 ${large} 1 ${point(from + span - gap / 2)}" fill="none" style="stroke:var(--${COLORS[i]})" stroke-width="${STROKE}"/>`
    from += span
    return path
  })
}

export function draw(data: Row[], { unit, top, left, right, text, fail }: Context): Plot {
  // The sort is stable, so ties keep their input order.
  const rows = data.toSorted((a, b) => b.value - a.value)
  const sum = rows.reduce((total, row) => total + row.value, 0)
  const total = number(sum)
  const caption = unit ? `${unit} total` : 'total'
  const totalStyle = TOTAL_STYLES.find((style) => width(total, style) <= TOTAL_MAX)
  if (!totalStyle) fail('data: the total is too wide for the middle of the ring; use a larger unit (thousands, millions)')
  if (width(caption, 'lab') > CAPTION_MAX) fail('unit: too long for the middle of the ring; shorten it')

  const shown = rows.map((row) => ({
    ...row,
    share: row.value / sum,
    amount: number(row.value, unit),
    part: percent(row.value / sum),
  }))
  const widest = (key: 'part' | 'amount', style: Style) => Math.ceil(Math.max(...shown.map((row) => width(row[key], style))))

  // Share and value columns are as wide as their widest text, then labels; the small bars get what is left.
  const table = left + 294
  const labelX = table + 20
  const shareSpace = widest('part', 'lab')
  const amountSpace = widest('amount', 'num')
  const amountRight = right - Math.max(64, shareSpace + 16)
  const barEnd = amountRight - amountSpace - 16
  const labelMax = barEnd - BAR_MIN - 14 - labelX
  const needed = Math.min(LABEL_KEPT, Math.max(LABEL_MIN, ...rows.map((row) => width(row.label, 'li'))))
  if (labelMax < needed) fail('data: the values are too wide to leave room for the table; use a shorter unit or a larger one (thousands, millions)')
  const names = shortenAll(rows.map((row) => ({ path: `${row.path}.label`, label: row.label })), 'li', Math.max(labelMax, LABEL_MIN), fail)
  const labelSpace = Math.max(LABEL_MIN, Math.ceil(Math.max(...names.map((name) => width(name, 'li')))))
  const barX = labelX + labelSpace + 14
  const full = Math.max(0, Math.min(BAR_MAX, barEnd - barX))

  const cx = left + 142
  const cy = top + CENTRE_Y
  const sizes = lengths(shown.map((row) => row.value), full)
  const lines = shown.map((row, i) => {
    const middle = cy + (i - (shown.length - 1) / 2) * ROW
    const y = middle + 4
    const color = `style="fill:var(--${COLORS[i]})"`
    return [
      `<circle cx="${table + 5}" cy="${middle}" r="5" ${color}/>`,
      text(names[i], { style: 'li', x: labelX, y, max: labelSpace, name: `${row.path}.label` }),
      `<rect class="track" x="${barX}" y="${middle - 4}" width="${r1(full)}" height="8" rx="4"/>`,
      `<rect x="${barX}" y="${middle - 4}" width="${sizes[i]}" height="8" rx="${r1(Math.min(4, sizes[i] / 2))}" ${color}/>`,
      text(row.amount, { style: 'num', x: amountRight, y: y + 1, anchor: 'end', max: amountSpace, name: `${row.path}.value` }),
      text(row.part, { style: 'lab', x: right, y, anchor: 'end', max: shareSpace, name: `${row.path}.share` }),
    ].join('')
  })

  return {
    body: [
      `<circle class="ring" cx="${cx}" cy="${cy}" r="${RADIUS}" fill="none" style="stroke:var(--hair)" stroke-width="${STROKE}"/>`,
      ...ring(shown.map((row) => row.share), cx, cy),
      totalStyle ? text(total, { style: totalStyle, x: cx, y: cy + 8, anchor: 'middle', max: TOTAL_MAX, name: 'total' }) : '',
      text(caption, { style: 'lab', x: cx, y: cy + 28, anchor: 'middle', max: CAPTION_MAX, name: 'unit' }),
      ...lines,
    ].join('\n'),
    bottom: top + HEIGHT,
    desc: `${shown.map((row) => `${row.label} ${row.amount} (${row.part})`).join(', ')}, total ${number(sum, unit)}`,
    defs: '',
  }
}
