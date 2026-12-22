// Paired geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('paired')
const data = (pairs, names = ['before', 'after']) => ({ series: names, rows: pairs.map((values, i) => ({ label: `row ${i}`, values })) })
const chart = (pairs, extra) => svgFor(spec(data(pairs), extra))
const times = (n, pair) => Array.from({ length: n }, () => pair)

// The painted box of each bar of a series: a 1px outline reaches half a pixel outside its rect.
const bars = (svg, series) =>
  marks(svg, new RegExp(`<rect class="bar${series}"[^>]*/>`, 'g')).map((bar) => {
    const edge = bar.style.includes('stroke') ? 0.5 : 0
    const round = (n) => Math.round(n * 10) / 10
    return [round(bar.x - edge), round(bar.y - edge), round(+bar.width + 2 * edge), round(+bar.height + 2 * edge)]
  })
const places = (svg, style) => labels(svg, style).map((t) => [t.value, Number(t.x), Number(t.y)])

test('pairs stand on the baseline, side by side in input order, with heights from a shared scale', () => {
  const svg = chart([[1, 4], [2, 0]])
  // Title alone: content starts at 90. The plot is 19 lower for the values and 150 high, so its baseline is 259.
  // One-digit ticks put the plot at 45, so each of the two groups is 323.5 wide: centres 206.75 and 530.25.
  // Bars are 28 wide and 6 apart, and the scale runs from 0 to 4.
  assert.deepEqual(bars(svg, 0), [[175.8, 221.5, 28, 37.5], [499.3, 184, 28, 75]])
  assert.deepEqual(bars(svg, 1), [[209.8, 109, 28, 150]])
  assert.deepEqual(places(svg, 'num'), [['4', 223.8, 102], ['0', 547.3, 252]])
  // Axis ticks are lab too, so they come first.
  assert.deepEqual(places(svg, 'lab').slice(0, 9), [
    ['0', 35, 263], ['1', 35, 225.5], ['2', 35, 188], ['3', 35, 150.5], ['4', 35, 113],
    ['1', 189.8, 214.5], ['row 0', 206.8, 279], ['2', 513.3, 177], ['row 1', 530.3, 279],
  ])
  assert.equal(height(svg), 341)
})

test('the comparison is lighter with a full outline and the lead is solid mint', () => {
  const svg = chart([[1, 2]])
  const [before] = marks(svg, /<rect class="bar0"[^>]*\/>/g)
  const [after] = marks(svg, /<rect class="bar1"[^>]*\/>/g)
  assert.equal(before.style, 'fill:var(--sky);stroke:var(--sky)')
  assert.equal(before['fill-opacity'], '.35')
  assert.equal(after.style, 'fill:var(--mint)')
  assert.equal(after['fill-opacity'], undefined)
  const [ring, dot] = marks(svg, /<circle [^>]*\/>/g)
  assert.deepEqual([ring.style, ring['stroke-width']], ['fill:none;stroke:var(--sky)', '2'])
  assert.deepEqual([dot.style, dot['stroke-width']], ['fill:var(--mint);stroke:var(--mint)', '0'])
  assert.deepEqual(texts(svg, 'lab').slice(-3, -1), ['before', 'after'])
})

test('bars narrow with the group at 12 rows', () => {
  const svg = chart(times(12, [1, 4]))
  // 647 / 12 per group: bars 17.3 wide and 4.3 apart round the first centre, 71.96.
  assert.deepEqual(bars(svg, 0)[0], [52.5, 221.5, 17.3, 37.5])
  assert.deepEqual(bars(svg, 1)[0], [74.1, 109, 17.3, 150])
  assert.equal(bars(svg, 1)[11][0], 667.2)
})

test('wide values go one above the other over the pair, the comparison on top', () => {
  const svg = chart(times(6, [12000, 9000]), { unit: 'ms' })
  // "15,000 ms" ticks put the plot at 99, and two lines of values put the baseline at 274. The bars are 120 and 90 high.
  assert.deepEqual(places(svg, 'num')[0], ['9,000 ms', 148.4, 147])
  assert.deepEqual(places(svg, 'lab').find(([value]) => value === '12,000 ms'), ['12,000 ms', 148.4, 132])
  assert.deepEqual(bars(svg, 0)[0].slice(1), [154, 28, 120])
  assert.deepEqual(bars(svg, 1)[0].slice(1), [184, 28, 90])
  assert.ok(texts(svg, 'lab').includes('15,000 ms'))
})

test('the lead value takes the small ink style only when the large one does not fit', () => {
  const svg = chart(times(11, [100000, 90000]))
  assert.deepEqual(texts(svg, 'num'), [])
  assert.deepEqual(texts(svg, 'key'), Array(11).fill('90,000'))
  assert.equal(texts(svg, 'lab').filter((value) => value === '100,000').length, 12)
})

test('values that cannot be labelled fail with what to change', () => {
  const errors = errorsFor(spec(data(times(12, [1234567, 1])), { unit: 'ms' }))
  assert.deepEqual(errors, ['data: the values are too wide to label 12 rows; use a shorter unit or a larger one (thousands, millions), or fewer rows'])
})

test('zero draws no bar, and any other value at least 2px', () => {
  const svg = chart([[0, 1000], [0.001, 0]])
  // "1,000" ticks move the plot to 72, so the second group is centred on 537.
  assert.deepEqual(bars(svg, 0), [[506, 257, 28, 2]])
  assert.equal(bars(svg, 1).length, 1)
  assert.deepEqual(chart([[0, 0]]).match(/class="bar\d"/g), null)
  assert.deepEqual(texts(chart([[0, 0]]), 'num'), ['0'])
})

test('category labels wrap under their group and the card grows with them', () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ label: `stage ${i + 1}`, values: [1, 2] }))
  const svg = svgFor(spec({ series: ['a', 'b'], rows }))
  const lines = places(svg, 'lab').filter(([value]) => value === 'stage' || value === '12')
  // "0.5" ticks move the plot to 59: groups are 52.75 wide and the last is centred on 665.6.
  assert.deepEqual(lines.slice(-2), [['stage', 665.6, 279], ['12', 665.6, 293]])
  assert.equal(height(svg), 355)
})

test('a long label loses its end, a long word is cut, and the description keeps both whole', () => {
  const label = 'Supercalifragilisticexpialidocious requests that wait for the database server to answer them at last'
  const svg = svgFor(spec({ series: ['a', 'b'], rows: Array.from({ length: 6 }, (_, i) => ({ label: `${i} ${label}`, values: [1, 2] })) }))
  const shown = texts(svg, 'lab')
  assert.ok(shown.some((line) => /^Superc.*…$/.test(line)))
  assert.ok(shown.filter((line) => line.endsWith('…')).length >= 12)
  assert.ok(svg.includes(`0 ${label}: a 1, b 2; 1 ${label}`))
})

test('labels that would look alike are refused, and equal labels are allowed', () => {
  const pair = (a, b) => ({ series: ['a', 'b'], rows: [a, b].map((label) => ({ label, values: [1, 2] })) })
  const prose = 'Time spent waiting for the database server to reply to the request from replica'.repeat(3)
  assert.match(errorsFor(spec(pair(`${prose} A`, `${prose} B`))).join('\n'), /data\.rows\[0\]\.label and data\.rows\[1\]\.label: both shorten to/)
  svgFor(spec(pair('same', 'same')))
})

test('the description names both series with the unit, in input order', () => {
  const svg = svgFor(spec(data([[1, 2], [4, 3]], ['main', 'branch']), { unit: 'ms' }))
  assert.ok(svg.includes('<desc>row 0: main 1 ms, branch 2 ms; row 1: main 4 ms, branch 3 ms</desc>'))
})

test('the data is checked', () => {
  const errors = errorsFor(spec({ series: ['only'], rows: [{ label: 'x', values: [-1] }] })).join('\n')
  assert.match(errors, /data\.series: expected an array of 2 names/)
  assert.match(errors, /data\.rows\[0\]\.values\[0\]: expected a finite number, 0 or more/)
})

stress('paired', {
  'paired-label-collision.fail.json': /data\.rows\[0\]\.label and data\.rows\[1\]\.label: both shorten to/,
  'paired-series-collision.fail.json': /data\.series\[0\] and data\.series\[1\]: both shorten to/,
  'paired-tiny.fail.json': /data: the values are too small to label an axis/,
  'paired-too-many.fail.json': /data\.rows: expected an array of 1 to 12 rows, received an array of 13/,
  'paired-value-too-wide.fail.json': /data: the values are too wide to label 12 rows/,
})
