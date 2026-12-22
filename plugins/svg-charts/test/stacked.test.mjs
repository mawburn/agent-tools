// Stacked geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('stacked')
const table = (series, ...rows) => ({ series, rows: rows.map((values, i) => ({ label: i ? 'b' : 'abcdefghij', values })) })
const abc = ['a', 'b', 'c']

const segments = (svg) =>
  marks(svg, /<rect [^>]*style="fill:var\(--\w+\)"\/>/g).map((r) => [Number(r.x), Number(r.y), Number(r.width), Number(r.height), r.style.slice(11, -1)])
const spans = (svg) => segments(svg).map(([x, , w]) => [x, w])
const clips = (svg) => marks(svg, /<rect x[^>]*rx="14"\/>/g).map((r) => [Number(r.x), Number(r.y), Number(r.width), Number(r.height)])
const inside = (svg) => labels(svg, 'seg').map((l) => [l.value, Number(l.x), Number(l.y)])

// A ten-character mono label is 77px, so bars start at 28 + 77 + 16 = 121. The total "10" is 14px, so they are
// 692 - 14 - 14 - 121 = 543px long. Title at 60 and nothing else: rows start at 96, 50 apart.
test('segments take their exact shares, in series order, with a 3px gap between them', () => {
  const svg = svgFor(spec(table(abc, [5, 3, 2], [2, 3, 5])))
  assert.deepEqual(clips(svg), [[121, 96, 543, 28], [121, 146, 543, 28]])
  assert.deepEqual(segments(svg).slice(0, 3), [
    [121, 96, 268.5, 28, 'mint'],
    [392.5, 96, 159.9, 28, 'purple'],
    [555.4, 96, 108.6, 28, 'gold'],
  ])
  assert.deepEqual(segments(svg).slice(3).map(([x, y]) => [x, y]), [[121, 146], [229.6, 146], [392.5, 146]])
  assert.deepEqual(inside(svg).slice(0, 4), [['50%', 135, 114.5], ['30%', 406.5, 114.5], ['20%', 569.4, 114.5], ['20%', 135, 164.5]])
  assert.deepEqual(labels(svg, 'li').map((l) => [l.value, l.x, l.y]), [['abcdefghij', '105', '114.5'], ['b', '105', '164.5']])
  assert.deepEqual(labels(svg, 'lab').slice(0, 2).map((l) => [l.value, l.x, l.y]), [['10', '692', '114'], ['10', '692', '164']])
})

test('series keep their colour when a row has no part of one', () => {
  const svg = svgFor(spec(table(abc, [0, 0, 10], [5, 0, 5])))
  assert.deepEqual(segments(svg).map(([x, , w, , color]) => [x, w, color]), [
    [121, 543, 'gold'],
    [121, 268.5, 'mint'],
    [392.5, 271.5, 'gold'],
  ])
  assert.deepEqual(texts(svg, 'seg'), ['100%', '50%', '50%'])
  assert.deepEqual(marks(svg, /<circle [^>]*>/g).map((c) => c.style.match(/fill:var\(--(\w+)\)/)[1]), ['mint', 'purple', 'gold'])
})

// The total "1,000,001" is 61px, which leaves 496px; "536" is 21px, which leaves 536.
test('a tiny part shows 2px, takes a gap no wider than itself, and the row keeps its length', () => {
  const two = ['a', 'b']
  assert.deepEqual(spans(svgFor(spec(table(two, [1000000, 1])))), [[121, 491], [615, 2]])
  assert.deepEqual(spans(svgFor(spec(table(two, [1, 1000000])))), [[121, 2], [125, 492]])
  // A 5px share paints half and leaves half.
  assert.deepEqual(spans(svgFor(spec(table(two, [5, 531])))), [[121, 2.5], [126, 531]])
  const svg = svgFor(spec(table(['a', 'b', 'c', 'd', 'e'], [1e9, 1, 1, 1, 1])))
  const many = spans(svg)
  assert.deepEqual(many.slice(1).map(([, w]) => w), [2, 2, 2, 2])
  assert.equal(many.at(-1)[0] + many.at(-1)[1], 121 + clips(svg)[0][2])
})

test('a percentage is printed only where it fits with its padding', () => {
  // "11%" is 29.9px and needs 14px each side: a 58px segment holds it, a 57px one does not.
  assert.deepEqual(texts(svgFor(spec(table(['a', 'b'], [61, 475]))), 'seg'), ['11%', '89%'])
  assert.deepEqual(texts(svgFor(spec(table(['a', 'b'], [60, 476]))), 'seg'), ['89%'])
})

test('a share is 0% or 100% only when exact', () => {
  // In floating point 1e15 / (1e15 + 0.01) is exactly 1.
  const svg = svgFor(spec(table(['a', 'b'], [1e15, 0.01])))
  assert.deepEqual(texts(svg, 'seg'), ['&gt;99%'])
  assert.match(svg, /a 1,000,000,000,000,000 \(&gt;99%\), b 0\.01 \(&lt;1%\)/)
  // A share too small for a float still draws and is not called 0%.
  const tiny = svgFor(spec(table(['a', 'b'], [5e-324, 1e10])))
  assert.equal(spans(tiny)[0][1], 2)
  assert.match(tiny, /a &lt;0\.001 \(&lt;1%\)/)
})

test('rows keep input order; totals and desc carry the values with the unit', () => {
  const data = { series: ['won', 'lost'], rows: [{ label: 'Main', values: [1, 0] }, { label: 'Branch', values: [1500, 500] }] }
  const svg = svgFor(spec(data, { unit: 'runs' }))
  assert.deepEqual(texts(svg, 'li'), ['Main', 'Branch'])
  assert.deepEqual(texts(svg, 'lab').slice(0, 2), ['1 runs', '2,000 runs'])
  assert.ok(svg.includes('<desc>Main: won 1 runs (100%), lost 0 runs (0%); total 1 runs. Branch: won 1,500 runs (75%), lost 500 runs (25%); total 2,000 runs</desc>'))
})

test('the reference layout is 300 high and each row adds 50', () => {
  const example = JSON.parse(readFileSync(join(import.meta.dirname, '../examples/stacked.json'), 'utf8'))
  assert.equal(height(svgFor(example)), 300)
  example.data.rows.push({ label: 'Third', values: [1, 1, 1] })
  assert.equal(height(svgFor(example)), 350)
})

test('a row needs a sum above 0', () => {
  assert.deepEqual(errorsFor(spec(table(['a', 'b'], [0, 0]))), ['data.rows[0].values: expected values that add up to more than 0, received 0'])
  // A bad value is reported once, not again as a bad sum.
  assert.equal(errorsFor(spec(table(['a', 'b'], [0, -1]))).length, 1)
})

test('the example on disk is what the spec renders', () => {
  const read = (name) => readFileSync(join(import.meta.dirname, '../examples', name), 'utf8')
  assert.equal(svgFor(JSON.parse(read('stacked.json'))), read('stacked.svg').replaceAll('\r\n', '\n'))
})

stress('stacked', {
  'stacked-negative.fail.json': /data\.rows\[0\]\.values\[1\]: expected a finite number, 0 or more, received -1/,
  'stacked-series-collision.fail.json': /data\.series\[0\] and data\.series\[1\]: both shorten to/,
  'stacked-too-many-rows.fail.json': /data\.rows: expected an array of 1 to 10 rows, received an array of 11/,
  'stacked-too-many-series.fail.json': /data\.series: expected an array of 2 to 5 names, received an array of 6/,
  'stacked-total-too-wide.fail.json': /data: the totals are too wide/,
  'stacked-zero-row.fail.json': /data\.rows\[1\]\.values: expected values that add up to more than 0, received 0/,
})
