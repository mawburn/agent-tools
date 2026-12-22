// Dumbbell geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { baselines, errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('dumbbell')
const rows = (...pairs) => pairs.map(([before, after], i) => ({ label: `row ${i}`, before, after }))

const circles = (svg, name) => marks(svg, new RegExp(`<circle class="${name}"[^>]*/>`, 'g'))
const centres = (svg, name) => circles(svg, name).map((c) => [Number(c.cx), Number(c.cy)])
const connectors = (svg) => marks(svg, /<rect [^>]*fill="url\(#db[ud]\)"[^>]*\/>/g)
const boxes = (list) => list.map((c) => [Number(c.x), Number(c.y), Number(c.width), Number(c.height)])
const pills = (svg) => texts(svg, 'pill')

// With the labels "row N" and short values, the plot runs from x = 85 (28 + 39 for the label + 18) to 560: the after
// column is 34 wide, the pill 56, and they sit 18 apart and 24 from the plot. The axis below ends at 400.
const CHART = rows([400, 100], [200, 300])

test('ring, dot and connector sit at their values, in input order', () => {
  const svg = svgFor(spec(CHART))
  assert.deepEqual(centres(svg, 'before'), [[560, 108], [322.5, 144]])
  assert.deepEqual(centres(svg, 'after'), [[203.8, 108], [441.3, 144]])
  assert.deepEqual(circles(svg, 'before').map((c) => c.r), ['5.5', '5.5'])
  assert.deepEqual(circles(svg, 'after').map((c) => c.r), ['6.5', '6.5'])
  assert.deepEqual(boxes(connectors(svg)), [[203.8, 106, 356.2, 4], [322.5, 142, 118.8, 4]])
  assert.deepEqual(texts(svg, 'li'), ['row 0', 'row 1'])
})

test('the connector is mint at the after end in both directions', () => {
  const svg = svgFor(spec(CHART))
  assert.deepEqual(connectors(svg).map((c) => c.fill), ['url(#dbd)', 'url(#dbu)'])
  const stops = (id) => [...svg.match(new RegExp(`<linearGradient id="${id}"[^>]*>.*?</linearGradient>`))[0].matchAll(/var\(--(\w+)\)/g)].map((m) => m[1])
  // Left to right: after is on the left of a decrease and on the right of an increase.
  assert.deepEqual(stops('dbd'), ['mint', 'sky'])
  assert.deepEqual(stops('dbu'), ['sky', 'mint'])
})

test('axis, columns and headers are in their places', () => {
  const svg = svgFor(spec(CHART, { unit: 'ms' }))
  const plain = svgFor(spec(CHART))
  const ticks = labels(plain, 'lab').filter((l) => /^\d+$/.test(l.value) && l['text-anchor'] === 'middle')
  assert.deepEqual(ticks.map((t) => [t.value, Number(t.x), Number(t.y)]), [['0', 85, 178], ['100', 203.8, 178], ['200', 322.5, 178], ['300', 441.3, 178], ['400', 560, 178]])
  assert.match(plain, /d="M85\.5 92V160"/)
  assert.match(svg, />400 ms</)

  const rects = marks(plain, /<rect class="change"[^>]*\/>/g)
  assert.deepEqual(boxes(rects), [[584, 98, 56, 20], [584, 134, 56, 20]])
  assert.deepEqual(labels(plain, 'pill').map((l) => [Number(l.x), Number(l.y)]), [[612, 112], [612, 148]])
  const at = (value) => labels(plain, 'lab').find((l) => l.value === value)
  assert.deepEqual([at('change').x, at('change').y], ['612', '86'])
  assert.deepEqual([at('after').x, at('after').y, at('after')['text-anchor']], ['692', '86', 'end'])
  assert.deepEqual(labels(plain, 'li').map((l) => [l.x, l.y]), [['28', '112.5'], ['28', '148.5']])
})

test('each row is 36 below the last and the card follows', () => {
  const one = svgFor(spec(rows([1, 2])))
  const three = svgFor(spec(rows([1, 2], [2, 3], [3, 4])))
  assert.deepEqual(centres(three, 'after').map(([, y]) => y), [108, 144, 180])
  assert.equal(height(one), 202)
  assert.equal(height(three), 274)
})

test('a wide label and a wide after value take their room from the plot', () => {
  const svg = svgFor(spec([{ label: 'abcdefghij', before: 0, after: 4_000_000_000 }]))
  // Label 10 * 0.586 * 1.05 * 12.5 = 76.9 -> 77, so x0 = 123. The after value has 13 characters of 6.77 -> 88, and
  // the pill "+4,000,000,000" has 14 of 7.38 = 103.4 -> 104, plus 20. The plot ends at 692 - 88 - 18 - 124 - 24.
  assert.deepEqual(centres(svg, 'before'), [[123, 108]])
  assert.deepEqual(centres(svg, 'after'), [[438, 108]])
})

test('the pill is signed and neutral, and the after column shows the after value', () => {
  const svg = svgFor(spec(rows([100, 49], [100, 120], [0, 5], [7, 7], [1000, 1001], [1000, 999], [1000, 1], [5, 0]), { unit: 'ms' }))
  assert.deepEqual(pills(svg), ['−51%', '+20%', '+5 ms', 'no change', 'up &lt;1%', 'down &lt;1%', 'down &gt;99%', '−100%'])
  assert.deepEqual(texts(svg, 'lab').filter((t) => t.endsWith(' ms')).slice(-8), ['49 ms', '120 ms', '5 ms', '7 ms', '1,001 ms', '999 ms', '1 ms', '0 ms'])
  assert.doesNotMatch(svg, /better|worse/)
})

test('equal or nearly equal values put a wider ring around the dot and draw no backwards connector', () => {
  const equal = svgFor(spec(rows([200, 200], [0, 0], [400, 400])))
  assert.deepEqual(centres(equal, 'before'), centres(equal, 'after'))
  // The "no change" pill is 87 wide, so this plot ends at 529.
  assert.deepEqual(centres(equal, 'after'), [[307, 108], [85, 144], [529, 180]])
  assert.deepEqual(circles(equal, 'before').map((c) => c.r), ['9.5', '9.5', '9.5'])
  assert.equal(connectors(equal).length, 0)

  // 1 in 400 is 1.1px on the plot from 85 to 536.
  const near = svgFor(spec(rows([400, 399])))
  assert.equal(circles(near, 'before')[0].r, '9.5')
  assert.deepEqual(boxes(connectors(near)), [[534.9, 106, 1.1, 4]])
  assert.equal(connectors(near)[0].rx, '0.6')
})

test('the ring is drawn before the dot', () => {
  const svg = svgFor(spec(rows([1, 1])))
  assert.ok(svg.indexOf('<circle class="before"') < svg.indexOf('<circle class="after"'))
})

test('all zeros stand on an axis from 0 to 1', () => {
  const svg = svgFor(spec(rows([0, 0], [0, 0])))
  assert.deepEqual(centres(svg, 'after'), [[85, 108], [85, 144]])
  assert.deepEqual(pills(svg), ['no change', 'no change'])
})

test('the legend names the ring and the dot, and desc gives both values of every row', () => {
  const svg = svgFor(spec(CHART, { unit: 'ms' }))
  assert.match(svg, /<desc>row 0: before 400 ms, after 100 ms; row 1: before 200 ms, after 300 ms<\/desc>/)
  assert.match(svg, /fill:none;stroke:var\(--sky\)[^>]*><text[^>]*>before</)
  assert.match(svg, /fill:var\(--mint\);stroke:var\(--mint\)[^>]*><text[^>]*>after</)
  assert.equal(baselines(svg, 'li').length, 2)
})

test('rows are validated', () => {
  const errors = errorsFor(spec([{ label: '', before: -1, after: '2', extra: 1 }])).join('\n')
  assert.match(errors, /data\[0\]\.extra: unknown key/)
  assert.match(errors, /data\[0\]\.label: expected a non-empty string/)
  assert.match(errors, /data\[0\]\.before: expected a finite number, 0 or more, received -1/)
  assert.match(errors, /data\[0\]\.after: expected a finite number, 0 or more, received "2"/)
  assert.match(errorsFor(spec([])).join('\n'), /data: expected an array of 1 to 20 rows/)
})

test('values too small to label are refused', () => {
  assert.match(errorsFor(spec(rows([0.0001, 0.0002]))).join('\n'), /data: the values are too small to label an axis/)
})

test('tick labels that would be cut short are refused', () => {
  const errors = errorsFor(spec(rows([5, 5]), { unit: 'requests per second, median' }))
  assert.match(errors.join('\n'), /data: the values are too wide for the axis/)
})

stress('dumbbell', {
  'dumbbell-label-collision.fail.json': /data\[0\]\.label and data\[1\]\.label: both shorten to/,
  'dumbbell-negative.fail.json': /data\[0\]\.before: expected a finite number, 0 or more/,
  'dumbbell-too-many.fail.json': /data: expected an array of 1 to 20 rows, received an array of 21/,
  'dumbbell-too-wide.fail.json': /data: the labels and values leave too little room for the plot/,
})
