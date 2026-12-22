// 100% horizontal bars: each row is a pill cut into the shares of its total, with the total beside it.
import type { Context, Plot } from '../lib/card.mts'
import { number, percent } from '../lib/format.mts'
import { shortenAll } from '../lib/plot.mts'
import { r1 } from '../lib/scale.mts'
import { width } from '../lib/text.mts'
import type { Color } from '../lib/theme.mts'
import type { Checked, Table, Validator } from '../lib/validate.mts'

const COLORS: Color[] = ['mint', 'purple', 'gold', 'sky', 'pale']
const ROW = 50
const BAR = 28
const GAP = 3
const MIN_SHOWN = 2
const INSET = 14
const LABEL_MAX = 260
const BAR_MIN = 160

const sum = (values: number[]) => values.reduce((total, n) => total + n, 0)

export function read(data: unknown, v: Validator): Checked<Table> {
  const table = v.table(data, [2, 5], [1, 10])
  for (const row of table?.rows ?? []) {
    if (!row?.values?.every((n) => n !== undefined)) continue
    const total = sum(row.values)
    if (total === 0) v.fail(`${row.path}.values`, 'values that add up to more than 0', total)
  }
  return table
}

// `series` is the index of the part's series.
interface Part {
  value: number
  series: number
  share: number
}

// The nonzero parts of one row. Float division can round a share to exactly 0 or 1 when it is not.
function partsOf(values: number[], total: number): Part[] {
  const parts = values.map((value, series) => ({ value, series })).filter(({ value }) => value > 0)
  const most = parts.length > 1 ? 1 - Number.EPSILON : 1
  return parts.map((part) => ({ ...part, share: Math.min(most, Math.max(Number.MIN_VALUE, part.value / total)) }))
}

// Splits the bar by share. A part too small to see gets the least it needs, and the rest share what is left, so the
// row is never longer than the bar. Each part but the last ends in a gap no wider than what remains painted.
function slots(parts: Part[], full: number) {
  const least = parts.map((_, i) => (i < parts.length - 1 ? 2 * MIN_SHOWN : MIN_SHOWN))
  const fixed = new Set<number>()
  let scale: number
  let grew = true
  while (grew) {
    grew = false
    const free = full - sum([...fixed].map((i) => least[i]))
    scale = free / sum(parts.filter((_, i) => !fixed.has(i)).map((part) => part.share))
    parts.forEach((part, i) => {
      if (!fixed.has(i) && part.share * scale < least[i]) {
        fixed.add(i)
        grew = true
      }
    })
  }
  return parts.map((part, i) => {
    const slot = fixed.has(i) ? least[i] : part.share * scale
    return { ...part, slot, painted: i < parts.length - 1 ? slot - Math.min(GAP, slot / 2) : slot }
  })
}

export function draw({ series, rows }: Table, { unit, top, left, right, text, fail }: Context): Plot {
  const names = shortenAll(series.map((label, i) => ({ path: `data.series[${i}]`, label })), 'lab', 180, fail)
  const labels = shortenAll(rows.map((row) => ({ path: `${row.path}.label`, label: row.label })), 'li', LABEL_MAX, fail)
  const totals = rows.map((row) => number(sum(row.values), unit))

  const labelSpace = Math.ceil(Math.max(...labels.map((label) => width(label, 'li'))))
  const totalSpace = Math.ceil(Math.max(...totals.map((total) => width(total, 'lab'))))
  const x0 = left + labelSpace + 16
  const full = right - totalSpace - 14 - x0
  if (full < BAR_MIN) fail('data: the totals are too wide to leave room for the bars; use a shorter unit or a larger one (thousands, millions)')

  const defs: string[] = []
  const body = rows.map((row, i) => {
    const y = top + 6 + i * ROW
    defs.push(`<clipPath id="stack${i}"><rect x="${x0}" y="${y}" width="${r1(full)}" height="${BAR}" rx="${BAR / 2}"/></clipPath>`)
    let x = x0
    const rects: string[] = []
    const shares: string[] = []
    for (const part of slots(partsOf(row.values, sum(row.values)), full)) {
      rects.push(`<rect x="${r1(x)}" y="${y}" width="${r1(part.painted)}" height="${BAR}" style="fill:var(--${COLORS[part.series]})"/>`)
      const share = percent(part.share)
      const room = part.painted - 2 * INSET
      if (width(share, 'seg') <= room) {
        shares.push(text(share, { style: 'seg', x: r1(x + INSET), y: y + 18.5, max: room, name: `${row.path}.values[${part.series}]` }))
      }
      x += part.slot
    }
    return [
      `<g clip-path="url(#stack${i})">${rects.join('')}</g>`,
      ...shares,
      text(labels[i], { style: 'li', x: x0 - 16, y: y + 18.5, anchor: 'end', max: labelSpace, name: `${row.path}.label` }),
      text(totals[i], { style: 'lab', x: right, y: y + 18, anchor: 'end', max: totalSpace, name: `${row.path} total` }),
    ].join('')
  })

  const desc = rows.map((row, i) => {
    const parts = partsOf(row.values, sum(row.values))
    const said = row.values.map((value, j) => {
      const share = parts.find((part) => part.series === j)?.share ?? 0
      return `${series[j]} ${number(value, unit)} (${percent(share)})`
    })
    return `${row.label}: ${said.join(', ')}; total ${totals[i]}`
  })

  return {
    body: body.join('\n'),
    bottom: top + rows.length * ROW + 14,
    desc: desc.join('. '),
    defs: defs.join(''),
    legend: names.map((name, i) => ({ name, color: COLORS[i] })),
  }
}
