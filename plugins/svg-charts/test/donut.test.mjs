// Donut geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { baselines, errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('donut')
const rows = (...values) => values.map((value, i) => ({ label: `row ${i}`, value }))

// With a title and nothing else the plot starts at 90, which puts the centre of the ring here.
const CX = 170
const CY = 188
// 2 * pi * 74, the length of the ring's centre line.
const AROUND = 464.956

// Each slice as the distance along the ring, clockwise from the top, at which it starts and ends.
const arcs = (svg) =>
  [...svg.matchAll(/<path d="M([\d.]+),([\d.]+) A74 74 0 ([01]) 1 ([\d.]+),([\d.]+)"[^>]*var\(--(\w+)\)[^>]*stroke-width="20"\/>/g)].map((m) => {
    const along = (x, y) => {
      assert.ok(Math.abs(Math.hypot(x - CX, y - CY) - 74) < 0.01, `${x},${y} is off the ring`)
      return ((Math.atan2(y - CY, x - CX) + 2.5 * Math.PI) % (2 * Math.PI)) * 74
    }
    const start = along(+m[1], +m[2])
    const end = along(+m[4], +m[5])
    return { start, end, length: end - start, large: +m[3], color: m[6] }
  })
const close = (actual, expected) => {
  assert.equal(actual.length, expected.length)
  actual.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) < 0.02, `${actual} is not ${expected}`))
}
const small = (svg) => marks(svg, /<rect x="[^>]*height="8"[^>]*\/>/g)

test('slices follow each other clockwise from the top, proportional, largest first, with 2px gaps', () => {
  const svg = svgFor(spec(rows(25, 50, 25)))
  const slices = arcs(svg)
  // Half, a quarter and a quarter of the ring, each trimmed by 1px at both ends.
  close(slices.map((s) => s.start), [1, AROUND / 2 + 1, (3 * AROUND) / 4 + 1])
  close(slices.map((s) => s.end), [AROUND / 2 - 1, (3 * AROUND) / 4 - 1, AROUND - 1])
  assert.deepEqual(slices.map((s) => s.color), ['mint', 'purple', 'gold'])
  assert.deepEqual(slices.map((s) => s.large), [0, 0, 0])
  assert.deepEqual(texts(svg, 'li'), ['row 1', 'row 0', 'row 2'])
  assert.doesNotMatch(svg, /stroke-linecap="round"/)
  assert.deepEqual(marks(svg, /<circle class="ring"[^>]*\/>/g).map((c) => [c.cx, c.cy, c.r]), [['170', '188', '74']])
})

test('a slice of 0.01% keeps 2px of arc and 99.99% takes the long way round', () => {
  const [big, sliver] = arcs(svgFor(spec(rows(99.99, 0.01))))
  // The sliver is given 8/3 px of the ring, a quarter of which is gap.
  close([sliver.length, sliver.start], [2, AROUND - 8 / 3 + 1 / 3])
  close([big.start, big.end], [1, AROUND - 8 / 3 - 1])
  assert.equal(big.large, 1)
  assert.equal(sliver.large, 0)
})

test('three tiny slices are all visible, in order, without overlapping', () => {
  const [big, ...tiny] = arcs(svgFor(spec(rows(1000000, 1, 1, 1))))
  close(tiny.map((s) => s.length), [2, 2, 2])
  close(tiny.map((s) => s.start), [3, 2, 1].map((left) => AROUND - (left * 8) / 3 + 1 / 3))
  assert.ok(big.end < tiny[0].start)
})

test('a slice just over half is flagged large and one under is not', () => {
  assert.deepEqual(arcs(svgFor(spec(rows(51, 49)))).map((s) => s.large), [1, 0])
})

test('the total sits in the middle of the ring with the unit under it', () => {
  const svg = svgFor(spec(rows(412, 296, 188, 74), { unit: 'KB' }))
  const [total] = labels(svg, 'big')
  assert.deepEqual([total.value, total.x, total.y, total['text-anchor']], ['970', '170', '196', 'middle'])
  const caption = labels(svg, 'lab').find((l) => l.value === 'KB total')
  assert.deepEqual([caption.x, caption.y], ['170', '216'])
  assert.ok(texts(svgFor(spec(rows(1, 2))), 'lab').includes('total'))
  assert.match(svg, /<desc>row 0 412 KB \(42%\), row 1 296 KB \(31%\), row 2 188 KB \(19%\), row 3 74 KB \(8%\), total 970 KB<\/desc>/)
})

test('the total uses the largest style that fits the hole', () => {
  const styleOf = (value) => svgFor(spec(rows(value, 1))).match(/<text class="(\w+)" x="170" y="196"/)[1]
  // Totals of 999, 1,000, 999,999 and 99,999,999.
  assert.deepEqual([998, 999, 999998, 99999998].map(styleOf), ['big', 'call', 'title', 'num'])
})

test('the table is centred on the ring for 2, 3 and 4 rows', () => {
  for (const [values, middles] of [[[2, 1], [169, 207]], [[3, 2, 1], [150, 188, 226]], [[4, 3, 2, 1], [131, 169, 207, 245]]]) {
    const svg = svgFor(spec(rows(...values), { unit: 'ms' }))
    assert.deepEqual(marks(svg, /<circle cx="327"[^>]*\/>/g).map((dot) => Number(dot.cy)), middles)
    assert.deepEqual(baselines(svg, 'li'), middles.map((y) => y + 4))
    assert.deepEqual(baselines(svg, 'num'), middles.map((y) => y + 5))
    assert.deepEqual(marks(svg, /<rect class="track"[^>]*\/>/g).map((t) => Number(t.y)), middles.map((y) => y - 4))
    assert.deepEqual(small(svg).map((b) => Number(b.y)), middles.map((y) => y - 4))
    assert.equal(height(svg), 342)
  }
})

test('the small bars are scaled to the largest part, in the colour of its slice', () => {
  const svg = svgFor(spec(rows(100, 50, 25, 0.0001)))
  const tracks = marks(svg, /<rect class="track"[^>]*\/>/g)
  assert.deepEqual(tracks.map((t) => [t.x, t.width]), Array(4).fill(['406', '120']))
  assert.deepEqual(small(svg).map((b) => [b.x, b.width, b.style]), [
    ['406', '120', 'fill:var(--mint)'],
    ['406', '60', 'fill:var(--purple)'],
    ['406', '30', 'fill:var(--gold)'],
    ['406', '2', 'fill:var(--sky)'],
  ])
  assert.deepEqual(labels(svg, 'num').map((l) => l.x), Array(4).fill('628'))
  assert.deepEqual(texts(svg, 'lab').filter((t) => t.endsWith('%')), ['57%', '29%', '14%', '&lt;1%'])
})

test('long labels push the bars along and shrink them', () => {
  const svg = svgFor(spec([{ label: 'abcdefghij', value: 2 }, { label: 'b', value: 1 }]))
  // Ten mono characters are 77px: 342 + 77 + 14.
  assert.equal(small(svg)[0].x, '433')
  const long = svgFor(spec([{ label: 'word '.repeat(30), value: 2 }, { label: 'b', value: 1 }]))
  // A shortened label ends on a whole character, so the bar gets its minimum of 60px and less than one character more.
  const bar = Number(marks(long, /<rect class="track"[^>]*\/>/g)[0].width)
  assert.ok(bar >= 60 && bar < 68, `${bar}`)
})

test('ties keep their input order', () => {
  assert.deepEqual(texts(svgFor(spec(rows(7, 7, 7))), 'li'), ['row 0', 'row 1', 'row 2'])
})

test('invalid data is refused by key', () => {
  const errors = (data) => errorsFor(spec(data)).join('\n')
  assert.match(errors(rows(1)), /data: expected an array of 2 to 4 rows/)
  assert.match(errors(rows(1, 0)), /data\[1\]\.value: expected a finite number above 0, received 0/)
  assert.match(errors(rows(1, -1)), /data\[1\]\.value: expected a finite number above 0/)
  assert.match(errors(rows(1, '2')), /data\[1\]\.value/)
  assert.match(errors([{ label: 'a', value: 1, colour: 'red' }, null]), /data\[0\]\.colour: unknown key[\s\S]*data\[1\]: expected an object/)
  assert.match(errors({}), /data: expected an array/)
})

stress('donut', {
  'donut-label-collision.fail.json': /data\[1\]\.label and data\[0\]\.label: both shorten to/,
  'donut-negative.fail.json': /data\[1\]\.value: expected a finite number above 0, received -3/,
  'donut-too-many.fail.json': /data: expected an array of 2 to 4 rows, received an array of 5/,
  'donut-total-too-wide.fail.json': /data: the total is too wide for the middle of the ring/,
  'donut-unit-too-long.fail.json': /unit: too long for the middle of the ring/,
  'donut-zero.fail.json': /data\[1\]\.value: expected a finite number above 0, received 0/,
})
