// Bar geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { baselines, errorsFor, height, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('bar')
const rows = (...values) => values.map((value, i) => ({ label: `row ${i}`, value }))

// The painted box of each bar: a 1px outline reaches half a pixel outside its rect.
const bars = (svg) =>
  marks(svg, /<rect [^>]*fill="url\(#tb\)"[^>]*\/>/g).map((bar) => {
    const edge = bar.stroke ? 0.5 : 0
    const box = { x: bar.x - edge, y: bar.y - edge, width: +bar.width + 2 * edge, height: +bar.height + 2 * edge }
    return { ...bar, ...box }
  })
const tracks = (svg) => marks(svg, /<rect class="track"[^>]*\/>/g)
const widths = (svg) => bars(svg).map((bar) => Number(bar.width))

test('bar lengths are proportional to the values, largest first', () => {
  const svg = svgFor(spec(rows(25, 100, 50)))
  const full = Number(tracks(svg)[0].width)
  // Lengths are rounded to a tenth of a pixel.
  assert.deepEqual(widths(svg), [full, full / 2, full / 4].map((w) => Math.round(w * 10) / 10))
  assert.deepEqual(texts(svg, 'li'), ['row 1', 'row 2', 'row 0'])
  assert.deepEqual(texts(svg, 'num'), ['100', '50', '25'])
  assert.match(svg, /<desc>row 1 100, row 2 50, row 0 25<\/desc>/)
})

test('each bar sits on its track, beside its own label and value', () => {
  const svg = svgFor(spec(rows(3, 4, 1, 2)))
  // Title at 60 and nothing else: the first row is at 90 and each further one 32 lower.
  const tops = [90, 122, 154, 186]
  assert.deepEqual(tracks(svg).map((t) => Number(t.y)), tops)
  assert.deepEqual(bars(svg).map((b) => [b.x, b.y, b.height]), tracks(svg).map((t) => [Number(t.x), Number(t.y), 14]))
  assert.deepEqual(baselines(svg, 'li'), tops.map((y) => y + 11.5))
  assert.deepEqual(baselines(svg, 'num'), tops.map((y) => y + 12))
  assert.deepEqual(widths(svg).map((w) => Math.round((4 * w) / Number(tracks(svg)[0].width))), [4, 3, 2, 1])
})

test('the outline of a lighter bar stays inside its length', () => {
  const svg = svgFor(spec(rows(1000, 999.5, 1000, 0.0001)))
  const full = Number(tracks(svg)[0].width)
  assert.deepEqual(widths(svg), [full, full, Math.round(full * 9995) / 10000, 2].map((w) => Math.round(w * 10) / 10))
  assert.doesNotMatch(svg, /<rect [^>]*stroke-width/)
})

test('the columns fill the card: track starts after the widest label and ends before the values', () => {
  const svg = svgFor(spec([{ label: 'abcdefghij', value: 1 }]))
  // 10 mono characters: 10 * 0.586 * 1.05 * 12.5 = 76.9, so a 77px column, then a 14px gap.
  assert.equal(tracks(svg)[0].x, '119')
  // The value column is at least 44px, ending at the right padding: 692 - 44 - 119.
  assert.equal(tracks(svg)[0].width, '529')
})

test('ties keep their input order and only the first bar is emphasised', () => {
  const svg = svgFor(spec(rows(7, 7, 7)))
  assert.deepEqual(texts(svg, 'li'), ['row 0', 'row 1', 'row 2'])
  const [leader, ...others] = bars(svg)
  assert.equal(leader.filter, 'url(#gt)')
  assert.equal(leader['fill-opacity'], undefined)
  for (const other of others) {
    assert.equal(other.filter, undefined)
    assert.equal(other['fill-opacity'], '.5')
    assert.equal(other.stroke, 'url(#tb)')
    assert.equal(other['stroke-opacity'], undefined)
  }
})

test('a value that is not zero gets at least 2px and zero gets no bar', () => {
  const svg = svgFor(spec(rows(1000000, 0.0001, 0)))
  assert.equal(widths(svg).length, 2)
  assert.equal(widths(svg)[1], 2)
  assert.equal(tracks(svg).length, 3)
  assert.deepEqual(texts(svg, 'num'), ['1,000,000', '&lt;0.001', '0'])
})

test('all zeros draw tracks and no bars', () => {
  const svg = svgFor(spec(rows(0, 0)))
  assert.deepEqual(widths(svg), [])
  assert.equal(tracks(svg).length, 2)
})

test('the scale follows the data, however large or small', () => {
  for (const values of [[1e15, 5e14], [4e-12, 2e-12]]) {
    const svg = svgFor(spec(rows(...values)))
    const full = Number(tracks(svg)[0].width)
    assert.deepEqual(widths(svg), [full, Math.round(full * 5) / 10])
  }
})

test('the unit follows every value', () => {
  assert.deepEqual(texts(svgFor(spec(rows(1234.5, 2), { unit: 'ms' })), 'num'), ['1,234.5 ms', '2 ms'])
  assert.deepEqual(texts(svgFor(spec(rows(5), { unit: '%' })), 'num'), ['5%'])
})

test('card height follows the content', () => {
  const five = rows(5, 4, 3, 2, 1)
  const full = { kicker: 'k', subtitle: 's', callout: { value: '5', label: 'top' } }
  // The reference layout: five rows with every header part is 346 high, and each row adds 32.
  assert.equal(height(svgFor(spec(five, full))), 346)
  assert.equal(height(svgFor(spec([...five, { label: 'sixth', value: 1 }], full))), 378)
  // Title at 60 and nothing else: rows start at 90.
  assert.equal(height(svgFor(spec(rows(1)))), 90 + 32 + 52)
  // A callout taller than the header still clears the first row.
  assert.equal(height(svgFor(spec(rows(1), { callout: { value: '1', label: 'one' } }))), 134 + 32 + 52)
  // A source that wraps adds its lines.
  assert.equal(height(svgFor(spec(rows(1), { source: 'word '.repeat(30) }))), 90 + 32 + 52 + 16)
})

test('long paths keep their filename and the description keeps the whole label', () => {
  const label = `${'very-long-directory/'.repeat(6)}manifest.ts`
  const svg = svgFor(spec([{ label, value: 1 }]))
  const [shown] = texts(svg, 'li')
  assert.match(shown, /^very-long-directory\/.*…\/manifest\.ts$/)
  assert.ok(shown.length < label.length)
  assert.ok(svg.includes(`<desc>${label} 1</desc>`))
})

test('the same label twice is allowed', () => {
  svgFor(spec([{ label: 'same', value: 2 }, { label: 'same', value: 1 }]))
})

test('labels that collide are told how to differ', () => {
  const collide = (a, b) => errorsFor(spec([{ label: a, value: 1 }, { label: b, value: 2 }])).join('\n')
  const prose = 'Time spent waiting for the database server, replica'
  assert.match(collide(`${prose} A`, `${prose} B`), /make them differ near the start, or shorten them$/)
  const path = (middle) => `src/${'long/'.repeat(12)}${middle}/${'deeper/'.repeat(8)}index.ts`
  assert.match(collide(path('a'), path('b')), /make them differ near the start or the end$/)
})

test('a callout label moves down when the value hangs below its baseline', () => {
  const labelAt = (value) => baselines(svgFor(spec(rows(1), { callout: { value, label: 'gjpqy' } })), 'lab')[0]
  for (const value of ['30', '1,234.5 ms', '87%']) assert.equal(labelAt(value), 104, value)
  for (const value of ['gjy', '3 days/yr', '(3)', '3 ур']) assert.equal(labelAt(value), 108, value)
})

test('a callout keeps the filename of a path followed by other words', () => {
  const path = 'src/components/dashboard/widgets/RevenueBreakdownChart.tsx'
  for (const label of [`${path} edits`, `edits made this week to ${path}`]) {
    const svg = svgFor(spec(rows(1), { callout: { value: '1', label } }))
    assert.match(texts(svg, 'lab').join(' '), /…\/RevenueBreakdownChart\.tsx/, label)
  }
})

test('a callout label that is prose wraps, even when it ends in a path', () => {
  const svg = svgFor(spec(rows(1), { callout: { value: '1', label: 'changes made over the whole of the past month to ui/hud.ts' } }))
  const lines = texts(svg, 'lab').slice(0, 2)
  assert.equal(lines.join(' '), 'changes made over the whole of the past month to ui/hud.ts')
})

stress('bar', {
  'bar-label-collision.fail.json': /data\[0\]\.label and data\[1\]\.label: both shorten to/,
  'bar-title-too-long.fail.json': /title: too long to fit in 3 lines/,
  'bar-too-many.fail.json': /data: expected an array of 1 to 20 rows, received an array of 21/,
  'bar-value-too-wide.fail.json': /data: the values are too wide/,
})
