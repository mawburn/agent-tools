// Headline numbers, one to three tiles: the new value large, where it came from, and a pill saying better or worse.
import type { Context, Plot } from '../lib/card.mts'
import { refuseLookalikes } from '../lib/plot.mts'
import { change, number } from '../lib/format.mts'
import { r1 } from '../lib/scale.mts'
import { isPath, shorten, width, wrap } from '../lib/text.mts'
import type { Style } from '../lib/theme.mts'
import type { Checked, Spec, Validator } from '../lib/validate.mts'

const GAP = 16
const PAD = 16
const PILL_INSET = 14
const PILL_PAD = 10
const ARROW = Math.ceil(Math.max(width('▲', 'pill'), width('▼', 'pill')))
const ARROW_GAP = 4
const LINE = 14
// Largest first; all tiles take the same one, so that no number looks more important than another.
const VALUE_STYLES: Style[] = ['big', 'call', 'title', 'num']

interface Tile {
  path: string
  label: string
  from: number
  to: number
  better: 'up' | 'down'
  unit: string
}

export function read(data: unknown, v: Validator, spec: Checked<Spec>): Checked<Tile[]> {
  if (spec?.unit !== undefined) v.errors.push('unit: stats tiles can differ in unit; remove this key and set unit on each tile in data')
  return v.list(data, 'data', 1, 3, 'tiles')?.map((item, i) => {
    const path = `data[${i}]`
    const row = v.object(item, path, ['label', 'from', 'to', 'better', 'unit'])
    return row && {
      path,
      label: v.text(row.label, `${path}.label`),
      from: v.number(row.from, `${path}.from`, { min: 0 }),
      to: v.number(row.to, `${path}.to`, { min: 0 }),
      better: v.choice(row.better, `${path}.better`, ['up', 'down']),
      unit: row.unit === undefined ? '' : v.text(row.unit, `${path}.unit`),
    }
  })
}

// Up to two lines; only what is left after the first is shortened.
function labelLines(label: string, max: number) {
  // Wrapping would cut a long path apart, so a path too wide for a line is shortened first.
  const whole = label.toUpperCase().split(' ').map((word) => (isPath(word) ? shorten(word, 'lab', max) : word)).join(' ')
  const lines = wrap(whole, 'lab', max, Infinity)!
  if (lines.length <= 2) return lines
  return [lines[0], shorten(whole.slice(whole.indexOf(lines[1], lines[0].length)), 'lab', max)]
}

function judge({ from, to, better, unit }: Tile) {
  const { direction, amount } = change(from, to, unit)
  if (!direction) return { tint: 'ink', arrow: '', words: amount, spoken: amount }
  const good = direction === (better === 'up' ? 1 : -1)
  const verdict = good ? 'better' : 'worse'
  return {
    tint: good ? 'mint' : 'purple',
    arrow: direction > 0 ? '▲' : '▼',
    words: `${amount} ${verdict}`,
    spoken: `${direction > 0 ? 'up' : 'down'} ${amount}, ${verdict}`,
  }
}

export function draw(data: Tile[], { top, left, right, text, fail }: Context): Plot {
  const w = (right - left - GAP * (data.length - 1)) / data.length
  const inner = Math.floor(w - 2 * PAD)
  const tiles = data.map((tile) => {
    const judged = judge(tile)
    const arrowSpace = judged.arrow ? ARROW + ARROW_GAP : 0
    return {
      ...tile,
      ...judged,
      lines: labelLines(tile.label, inner),
      value: number(tile.to, tile.unit),
      origin: `from ${number(tile.from, tile.unit)}`,
      arrowSpace,
      pill: r1(arrowSpace + width(judged.words, 'pill') + 2 * PILL_PAD),
    }
  })

  refuseLookalikes(tiles.map((row) => ({ path: `${row.path}.label`, label: row.label })), tiles.map((tile) => tile.lines.join(' ')), fail)

  const style = VALUE_STYLES.find((name) => tiles.every((tile) => width(tile.value, name) <= inner))
  const advice = 'use a shorter unit or a larger one (thousands, millions)'
  for (const tile of tiles) {
    if (!style && width(tile.value, VALUE_STYLES.at(-1)!) > inner) fail(`${tile.path}.to: too wide for its tile; ${advice}`)
    if (width(tile.origin, 'lab') > inner) fail(`${tile.path}.from: too wide for its tile; ${advice}`)
    if (tile.pill > w - 2 * PILL_INSET) fail(`${tile.path}: the change from "from" to "to" is too wide for its tile; ${advice}, or bring from and to closer in scale`)
  }

  // One tile without room beside "from" moves every pill down, so that they stay level.
  const stacked = tiles.some((tile) => PAD + width(tile.origin, 'lab') + 8 > w - PILL_INSET - tile.pill)
  const extra = (Math.max(...tiles.map((tile) => tile.lines.length)) - 1) * LINE
  const height = 112 + extra + (stacked ? 25 : 0)
  const pillTop = top + extra + (stacked ? 106 : 81)

  const body = tiles.map((tile, i) => {
    const x = r1(left + i * (w + GAP))
    const at = r1(x + PAD)
    const pillX = stacked ? at : r1(x + w - PILL_INSET - tile.pill)
    const paint = `fill:var(--${tile.tint})`
    const pillText = (value: string, offset: number, max: number, name: string) =>
      text(value, { style: 'pill', x: r1(pillX + PILL_PAD + offset), y: pillTop + 14.5, max, name })
    return [
      `<rect class="tile" x="${x}" y="${top}" width="${r1(w)}" height="${height}" rx="12" style="${paint};stroke:var(--${tile.tint})" fill-opacity=".08" stroke-opacity=".35"/>`,
      `<rect class="tab" x="${at}" y="${top}" width="28" height="3" rx="1.5" style="${paint}"/>`,
      ...tile.lines.map((line, j) => text(line, { style: 'lab', x: at, y: top + 28 + j * LINE, max: inner, name: `${tile.path}.label` })),
      text(tile.value, { style: style ?? VALUE_STYLES.at(-1)!, x: at, y: top + extra + 72, max: inner, name: `${tile.path}.to` }),
      text(tile.origin, { style: 'lab', x: at, y: top + extra + 96, max: inner, name: `${tile.path}.from` }),
      `<rect class="pillbox" x="${pillX}" y="${pillTop}" width="${tile.pill}" height="21" rx="10.5" style="${paint}" fill-opacity=".18"/>`,
      // Only the glyph takes the colour, and one text cannot hold two.
      tile.arrow ? pillText(tile.arrow, 0, ARROW, `${tile.path} arrow`).replace(' x=', ` style="${paint}" x=`) : '',
      pillText(tile.words, tile.arrowSpace, Math.ceil(width(tile.words, 'pill')), `${tile.path} change`),
    ].join('')
  })

  return {
    body: body.join('\n'),
    // The tiles are solid to their edge, so they need their own room above the source hairline.
    bottom: top + height + 18,
    desc: tiles.map((tile) => `${tile.label} ${number(tile.from, tile.unit)} to ${tile.value} (${tile.spoken})`).join(', '),
    defs: '',
  }
}
