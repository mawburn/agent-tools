// Before and after on one axis: a ring for before, a dot for after, joined, with the change in a pill.
import type { Context, Plot } from '../lib/card.mts'
import { change, number } from '../lib/format.mts'
import { gradient, shortenAll, xAxis } from '../lib/plot.mts'
import { axis, r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Style } from '../lib/theme.mts'
import type { Checked, Validator } from '../lib/validate.mts'

const ROW = 36
const LABEL_MAX = 200
const PLOT_MIN = 200

// The connector runs left to right, so each direction needs its own gradient to keep mint at the after end.
const DEFS =
  gradient('dbu', 'sky', 'mint') +
  gradient('dbd', 'mint', 'sky') +
  '<filter id="dbg" x="-100%" y="-100%" width="300%" height="300%"><feDropShadow dx="0" dy="0" stdDeviation="3" style="flood-color:var(--mint);flood-opacity:.6"/></filter>'

interface Row {
  path: string
  label: string
  before: number
  after: number
}

export function read(data: unknown, v: Validator): Checked<Row[]> {
  return v.list(data, 'data', 1, 20, 'rows')?.map((item, i) => {
    const path = `data[${i}]`
    const row = v.object(item, path, ['label', 'before', 'after'])
    return row && {
      path,
      label: v.text(row.label, `${path}.label`),
      before: v.number(row.before, `${path}.before`, { min: 0 }),
      after: v.number(row.after, `${path}.after`, { min: 0 }),
    }
  })
}

function pillText(before: number, after: number, unit?: string) {
  const { direction, amount } = change(before, after, unit)
  if (!direction) return amount
  // A sign in front of "<1%" or ">99%" reads as part of the comparison, so those take a word.
  if (/^[<>]/.test(amount)) return `${direction > 0 ? 'up' : 'down'} ${amount}`
  return `${direction > 0 ? '+' : '−'}${amount}`
}

const widest = (values: string[], style: Style) => Math.ceil(Math.max(...values.map((value) => width(value, style))))

export function draw(data: Row[], { unit, top, left, right, text, fail }: Context): Plot {
  const names = shortenAll(data.map((row) => ({ path: `${row.path}.label`, label: row.label })), 'li', LABEL_MAX, fail)
  const rows = data.map((row, i) => ({
    ...row,
    short: names[i],
    from: number(row.before, unit),
    to: number(row.after, unit),
    pill: pillText(row.before, row.after, unit),
  }))

  const labelSpace = widest(names, 'li')
  const pillTextSpace = widest(rows.map((row) => row.pill), 'pill')
  const pillWidth = Math.max(56, pillTextSpace + 20)
  const afterSpace = widest(['after', ...rows.map((row) => row.to)], 'lab')
  const pillX = right - afterSpace - 18 - pillWidth
  const pillMid = r1(pillX + pillWidth / 2)
  // Both gaps clear the largest mark, which is centred on the ends of the plot.
  const x0 = left + labelSpace + 18
  const x1 = pillX - 24
  if (x1 - x0 < PLOT_MIN) fail('data: the labels and values leave too little room for the plot; shorten the labels, or use a larger unit (thousands, millions)')

  const ax = axis(rows.flatMap((row) => [row.before, row.after]))

  const bottom = top + rows.length * ROW - 2
  const scale = xAxis(ax, { top: top + 2, bottom, x0, x1, left, right, unit, text, fail })

  const body = rows.map((row, i) => {
    const y = top + 18 + i * ROW
    const xb = scale.x(row.before)
    const xa = scale.x(row.after)
    const length = r1(Math.abs(xa - xb))
    // The dot would cover a ring this close to it, so the ring goes around the dot.
    const ring = length < 4 ? 9.5 : 5.5
    return [
      text(row.short, { style: 'li', x: left, y: y + 4.5, max: labelSpace, name: `${row.path}.label` }),
      length
        ? `<rect x="${Math.min(xa, xb)}" y="${y - 2}" width="${length}" height="4" rx="${r1(Math.min(2, length / 2))}" fill="url(#${row.after > row.before ? 'dbu' : 'dbd'})" opacity=".7"/>`
        : '',
      `<circle class="before" cx="${xb}" cy="${y}" r="${ring}" style="fill:var(--bg);stroke:var(--sky)" stroke-width="2"/>`,
      `<circle class="after" cx="${xa}" cy="${y}" r="6.5" style="fill:var(--mint)" filter="url(#dbg)"/>`,
      `<rect class="change" x="${pillX}" y="${y - 10}" width="${pillWidth}" height="20" rx="10" style="fill:var(--ink3)" fill-opacity=".18"/>`,
      text(row.pill, { style: 'pill', x: pillMid, y: y + 4, anchor: 'middle', max: pillWidth - 20, name: `${row.path} change` }),
      text(row.to, { style: 'lab', x: right, y: y + 4, anchor: 'end', max: afterSpace, name: `${row.path}.after` }),
    ].join('')
  })

  const headers = [
    text('change', { style: 'lab', x: pillMid, y: top - 4, anchor: 'middle', max: pillWidth, name: 'change header' }),
    text('after', { style: 'lab', x: right, y: top - 4, anchor: 'end', max: afterSpace, name: 'after header' }),
  ]

  return {
    body: [headers.join(''), scale.svg, ...body].join('\n'),
    bottom: bottom + 26,
    desc: rows.map((row) => `${row.label}: before ${row.from}, after ${row.to}`).join('; '),
    defs: DEFS,
    legend: [{ name: 'before', color: 'sky', ring: true }, { name: 'after', color: 'mint' }],
  }
}
