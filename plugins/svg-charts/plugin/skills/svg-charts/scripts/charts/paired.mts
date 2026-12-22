// Vertical bars in pairs, one pair per row in input order: the comparison in sky and lighter, the lead in mint.
import type { Context, Fail, Plot } from '../lib/card.mts'
import { number } from '../lib/format.mts'
import { refuseLookalikes, shortenAll, yAxis } from '../lib/plot.mts'
import { axis, r1 } from '../lib/scale.mts'
import { shorten, width, wrap } from '../lib/text.mts'
import type { Style } from '../lib/theme.mts'
import type { Table, Validator } from '../lib/validate.mts'

const PLOT = 150
const BAR_MAX = 28
const LINES = 3
const LINE = 14
// These scripts have no spaces, so breaking inside a run of them is normal wrapping rather than a split word.
const BREAKS_ANYWHERE = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u

export const read = (data: unknown, v: Validator) => v.table(data, [2, 2], [1, 12])

// Category labels as lines no wider than `max`. A word too wide for a line is cut with an ellipsis rather than split
// over two, and a label with too many lines loses its end.
function categoryLines(rows: Table['rows'], max: number, fail: Fail) {
  const clip = (word: string) => (width(word, 'lab') > max && !BREAKS_ANYWHERE.test(word) ? shorten(word, 'lab', max) : word)
  const clipped = rows.map((row) => row.label.split(' ').map(clip).join(' '))
  const lines = (label: string, budget: number) => wrap(shorten(label, 'lab', budget), 'lab', max, LINES)
  // The longest text that every label can be cut to and still wrap. One line's worth always does.
  let budget = max * LINES
  while (!clipped.every((label) => lines(label, budget))) budget -= 4

  const shown = clipped.map((label) => lines(label, budget)!)
  refuseLookalikes(rows.map((row) => ({ path: `${row.path}.label`, label: row.label })), shown.map((label) => label.join(' ')), fail)
  return shown
}

interface ValueLayout {
  // For the comparison and for the lead.
  styles: readonly [Style, Style]
  space: number
  stacked: boolean
}

// Where the two values of a pair go. Side by side, each over its own bar, is the first choice; then one above the other
// over the pair; then the same with the lead in the smaller size. Chosen once, so that every pair reads alike.
function valueLayout(rows: { amounts: string[] }[], group: number, offset: number): ValueLayout | undefined {
  const fits = (styles: readonly [Style, Style], space: number) => rows.every((row) => row.amounts.every((amount, i) => width(amount, styles[i]) <= space))
  const side = group - 2 * offset - 4
  const apart = rows.every((row) => (width(row.amounts[0], 'lab') + width(row.amounts[1], 'num')) / 2 + 4 <= 2 * offset)
  if (apart && fits(['lab', 'num'], side)) return { styles: ['lab', 'num'], space: side, stacked: false }
  for (const styles of [['lab', 'num'], ['lab', 'key']] as const) {
    if (fits(styles, group - 4)) return { styles, space: group - 4, stacked: true }
  }
}

export function draw({ series, rows }: Table, { unit, top, left, right, text, fail }: Context): Plot {
  const names = shortenAll(series.map((label, i) => ({ path: `data.series[${i}]`, label })), 'lab', 180, fail)
  const shown = rows.map((row) => ({ ...row, amounts: row.values.map((value) => number(value, unit)) }))
  const scale = axis(rows.flatMap((row) => row.values))
  const area = { left, right, unit }

  // The pair's width decides how much room the values need above the plot, and the axis labels decide the pair's width.
  const { x0 } = yAxis(scale, { ...area, top: 0, bottom: PLOT, text: () => '', fail: () => {} })
  const group = (right - x0) / rows.length
  const bar = r1(Math.min(BAR_MAX, group * 0.32))
  const gap = r1(Math.min(6, group * 0.08))
  const offset = (bar + gap) / 2
  let layout = valueLayout(shown, group, offset)
  if (!layout) {
    fail(`data: the values are too wide to label ${rows.length} rows; use a shorter unit or a larger one (thousands, millions), or fewer rows`)
    layout = { styles: ['lab', 'key'], space: group, stacked: true }
  }
  const { styles, space, stacked } = layout

  const plotTop = top + (stacked ? 34 : 19)
  const bottom = plotTop + PLOT
  const grid = yAxis(scale, { ...area, top: plotTop, bottom, text, fail })
  const labelSpace = Math.floor(group - 6)
  const lines = categoryLines(rows, labelSpace, fail)

  const body = shown.map((row, i) => {
    const centre = x0 + group * (i + 0.5)
    const heights = row.values.map((value) => (value === 0 ? 0 : Math.max(2, r1(scale.at(value) * PLOT))))
    const xs = [r1(centre - gap / 2 - bar), r1(centre + gap / 2)]
    const marks = heights.map((h, j) => {
      if (!h) return ''
      // The outlined bar is inset by half its stroke, so that both bars paint exactly their own length and width.
      const edge = j ? 0 : 0.5
      const colour = j ? 'fill:var(--mint)' : 'fill:var(--sky);stroke:var(--sky)'
      const rx = r1(Math.min(6, bar / 2, h / 2) - edge)
      return `<rect class="bar${j}" x="${r1(xs[j] + edge)}" y="${r1(bottom - h + edge)}" width="${r1(bar - 2 * edge)}" height="${r1(h - 2 * edge)}" rx="${rx}" style="${colour}"${j ? '' : ' fill-opacity=".35"'}/>`
    })
    const values = row.amounts.map((amount, j) => {
      const y = stacked ? bottom - Math.max(...heights) - 7 - (j ? 0 : 15) : bottom - heights[j] - 7
      const x = stacked ? centre : centre + (j ? offset : -offset)
      return text(amount, { style: styles[j], x: r1(x), y: r1(y), anchor: 'middle', max: space, name: `${row.path}.values[${j}]` })
    })
    const category = lines[i].map((line, j) =>
      text(line, { style: 'lab', x: r1(centre), y: bottom + 20 + j * LINE, anchor: 'middle', max: labelSpace, name: `${row.path}.label` }),
    )
    return [...marks, ...values, ...category].join('')
  })

  return {
    body: [grid.svg, ...body].join('\n'),
    bottom: bottom + 30 + (Math.max(...lines.map((label) => label.length)) - 1) * LINE,
    desc: shown.map((row) => `${row.label}: ${row.amounts.map((amount, i) => `${series[i]} ${amount}`).join(', ')}`).join('; '),
    defs: '',
    legend: [{ name: names[0], color: 'sky', ring: true }, { name: names[1], color: 'mint' }],
  }
}
