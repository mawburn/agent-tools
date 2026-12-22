// Horizontal bars, largest first, on a track. The leader is full strength and glows; the rest print lighter.
import type { Context, Plot } from '../lib/card.mts'
import { number } from '../lib/format.mts'
import { gradient, shortenAll } from '../lib/plot.mts'
import { lengths, r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Checked, Validator } from '../lib/validate.mts'

const ROW = 32
const LABEL_MAX = 260
const BAR_MIN = 160

const DEFS =
  gradient('tb', 'mint', 'gold') +
  '<filter id="gt" x="-40%" y="-150%" width="180%" height="400%"><feDropShadow dx="0" dy="0" stdDeviation="4" style="flood-color:var(--mint);flood-opacity:.6"/></filter>'

interface Row {
  path: string
  label: string
  value: number
}

export function read(data: unknown, v: Validator): Checked<Row[]> {
  return v.list(data, 'data', 1, 20, 'rows')?.map((item, i) => {
    const path = `data[${i}]`
    const row = v.object(item, path, ['label', 'value'])
    return row && {
      path,
      label: v.text(row.label, `${path}.label`),
      value: v.number(row.value, `${path}.value`, { min: 0 }),
    }
  })
}

export function draw(data: Row[], { unit, top, left, right, text, fail }: Context): Plot {
  // The sort is stable, so ties keep their input order.
  const rows = data.toSorted((a, b) => b.value - a.value)
  const names = shortenAll(rows.map((row) => ({ path: `${row.path}.label`, label: row.label })), 'li', LABEL_MAX, fail)
  const shown = rows.map((row, i) => ({ ...row, short: names[i], amount: number(row.value, unit) }))

  // Both columns are as wide as their widest text; the bars get what is left.
  const labelSpace = Math.ceil(Math.max(...shown.map((row) => width(row.short, 'li'))))
  const amountSpace = Math.ceil(Math.max(...shown.map((row) => width(row.amount, 'num'))))
  const x = left + labelSpace + 14
  const full = right - Math.max(44, amountSpace + 16) - x
  if (full < BAR_MIN) fail('data: the values are too wide to leave room for the bars; use a shorter unit or a larger one (thousands, millions)')

  const sizes = lengths(shown.map((row) => row.value), full)
  const body = shown.map((row, i) => {
    const y = top + i * ROW
    const w = sizes[i]
    // Lighter bars keep a full-strength outline: the fill alone is too faint to read in light mode. A stroke is centred
    // on its edge, so an outlined rect is inset by half of it to paint exactly the bar's length and height.
    const edge = i ? 0.5 : 0
    const style = i ? 'fill-opacity=".5" stroke="url(#tb)"' : 'filter="url(#gt)"'
    return [
      text(row.short, { style: 'li', x: x - 14, y: y + 11.5, anchor: 'end', max: labelSpace, name: `${row.path}.label` }),
      `<rect class="track" x="${x}" y="${y}" width="${r1(full)}" height="14" rx="7"/>`,
      w ? `<rect x="${x + edge}" y="${y + edge}" width="${r1(w - 2 * edge)}" height="${14 - 2 * edge}" rx="${r1(Math.min(7, w / 2) - edge)}" fill="url(#tb)" ${style}/>` : '',
      text(row.amount, { style: 'num', x: right, y: y + 12, anchor: 'end', max: amountSpace, name: `${row.path}.value` }),
    ].join('')
  })

  return {
    body: body.join('\n'),
    bottom: top + rows.length * ROW,
    desc: shown.map((row) => `${row.label} ${row.amount}`).join(', '),
    defs: DEFS,
  }
}
