// Histogram geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('histogram')
const chart = (values, bins, extra) => svgFor(spec({ values, bins }, extra))

// The painted box of each bar: a 1px outline reaches half a pixel outside its rect.
const bars = (svg) =>
  marks(svg, /<rect class="bin"[^>]*\/>/g).map((bar) => {
    const edge = bar['fill-opacity'] ? 0.5 : 0
    return { x: bar.x - edge, y: bar.y - edge, width: +bar.width + 2 * edge, height: +bar.height + 2 * edge, full: !edge }
  })
const rounded = (box) => Object.fromEntries(Object.entries(box).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 10) / 10 : v]))
// The counts as the description gives them, one per bin.
const counted = (svg) => [...svg.match(/<desc>(.*)<\/desc>/)[1].matchAll(/ to [^:]+: ([\d,]+)/g)].map((m) => Number(m[1].replaceAll(',', '')))
const edges = (svg) => {
  const desc = svg.match(/<desc>.*?bin: (.*); median/)[1]
  const parts = desc.split(', ').map((part) => part.match(/^(.*) to (.*): /))
  return [parts[0][1], ...parts.map((part) => part[2])]
}

// Title only, so the plot runs from 90 to 240. The count labels are one digit, 7px, so it starts at 28 + 7 + 10 = 45
// and 647px wide: four bins of 161.75.
const four = () => chart([0, 10, 12, 18, 40], 4)

test('bars stand on the baseline in their own slots, as tall as their counts', () => {
  const svg = four()
  assert.deepEqual(bars(svg).map(rounded), [
    { x: 48, y: 190, width: 155.8, height: 50, full: false },
    { x: 209.8, y: 90, width: 155.8, height: 150, full: true },
    // The third bin is empty and draws nothing.
    { x: 533.3, y: 190, width: 155.8, height: 50, full: false },
  ])
  assert.deepEqual(counted(svg), [1, 3, 0, 1])
})

test('the count axis and the bin edges are where the bars are', () => {
  const svg = four()
  const lab = labels(svg, 'lab')
  const ticks = lab.filter((l) => l['text-anchor'] === 'end')
  assert.deepEqual(ticks.map((l) => [l.value, +l.x, +l.y]), [['0', 35, 244], ['1', 35, 194], ['2', 35, 144], ['3', 35, 94]])
  const names = lab.filter((l) => l['text-anchor'] === 'middle')
  assert.deepEqual(names.map((l) => l.value), ['0', '10', '20', '30', '40'])
  // The last one is pulled inside the card: 692 less half of its 13.5px.
  assert.deepEqual(names.map((l) => +l.x), [45, 206.8, 368.5, 530.3, 685.2])
  assert.ok(names.every((l) => l.y === '260'))
})

test('the median is a dashed line over a halo, labelled above the plot', () => {
  const svg = four()
  // 45 + 12/40 * 647
  const [halo, line] = marks(svg, /<path [^>]*d="M239\.1 75V240"[^>]*\/>/g)
  assert.equal(halo.style, 'stroke:var(--bg)')
  assert.equal(halo['stroke-width'], '5')
  assert.equal(line.style, 'stroke:var(--ink)')
  assert.equal(line['stroke-dasharray'], '3 4')
  const [label] = labels(svg, 'key')
  assert.deepEqual([label.value, +label.x, +label.y, label['text-anchor']], ['median 12', 247.1, 83, undefined])
})

test('the median label changes sides when there is no room after the line', () => {
  const svg = chart([0, 9, 10, 10, 10], 2)
  const [label] = labels(svg, 'key')
  assert.equal(label['text-anchor'], 'end')
  // The median is the right end of the plot.
  assert.equal(+label.x, 692 - 8)
})

test('the median of an even count is halfway between the middle two', () => {
  assert.deepEqual(texts(chart([9, 1, 4, 2]), 'key'), ['median 3'])
})

test('bins that reach into the middle half of the data are full strength', () => {
  // Quartiles of 0..40 in steps of 5 are 10 and 30; the bin from 30 touches the upper one, the bin up to 10 does not.
  const svg = chart([0, 5, 10, 15, 20, 25, 30, 35, 40], 4)
  assert.deepEqual(bars(svg).map((b) => b.full), [false, true, true, true])
})

test('decimal data lands on the right side of its edges', () => {
  const svg = chart([0, 0.1, 0.2, 0.3, 0.6, 0.7], 7)
  assert.deepEqual(edges(svg), ['0', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7'])
  assert.deepEqual(counted(svg), [1, 1, 1, 1, 0, 0, 2])
  assert.deepEqual(counted(chart([0.1, 0.2, 0.3], 2)), [1, 2])
})

test('negative values get bins below zero', () => {
  const svg = chart([-25, -5, 5], 3)
  assert.deepEqual(edges(svg), ['−30', '−20', '−10', '0', '10'])
  assert.deepEqual(counted(svg), [1, 0, 1, 1])
})

test('there are never more than 30 bins', () => {
  const values = Array.from({ length: 311 }, (_, i) => i / 10)
  for (const bins of [29, 30]) {
    const svg = chart([...values, 31], bins)
    assert.deepEqual(edges(svg).slice(0, 3), ['0', '2', '4'])
    assert.equal(counted(svg).length, 16)
  }
})

test('one bin when all values are equal', () => {
  for (const [value, from, to] of [[46, '40', '50'], [0, '0', '1'], [-5, '−5', '−4'], [1e-9, '0', '0.001']]) {
    const svg = chart([value, value, value])
    assert.deepEqual(edges(svg), [from, to], String(value))
    assert.deepEqual(counted(svg), [3])
    assert.equal(bars(svg).length, 1)
  }
})

test('100,000 values are all counted', () => {
  const svg = chart(Array.from({ length: 100_000 }, (_, i) => i % 1000))
  assert.deepEqual(counted(svg), Array(10).fill(10_000))
})

test('a small count stays visible', () => {
  const svg = chart([...Array(1000).fill(1), 9], 2)
  assert.equal(bars(svg)[1].height, 2)
})

test('the unit goes on the edges and the median, not on the counts', () => {
  const svg = chart([1, 2, 3], 2, { unit: 'ms' })
  assert.deepEqual(texts(svg, 'key'), ['median 2 ms'])
  assert.ok(texts(svg, 'lab').includes('1 ms'))
  assert.ok(texts(svg, 'lab').includes('2'))
  assert.match(svg, /<desc>3 values, counted by bin: 1 ms to 2 ms: 1, 2 ms to 3 ms: 2; median 2 ms<\/desc>/)
})

test('the example has the counts and median of the reference', () => {
  const example = JSON.parse(readFileSync(join(import.meta.dirname, '../examples/histogram.json'), 'utf8'))
  const svg = svgFor(example)
  assert.equal(example.data.values.length, 312)
  assert.deepEqual(counted(svg), [4, 12, 28, 51, 74, 66, 43, 22, 9, 3])
  assert.deepEqual(texts(svg, 'key'), ['median 46'])
  assert.deepEqual(bars(svg).map((b) => b.full), [false, false, false, true, true, true, false, false, false, false])
  assert.equal(svg, readFileSync(join(import.meta.dirname, '../examples/histogram.svg'), 'utf8'))
  // The header ends below the callout label at 104, so the plot starts at 134.
  assert.equal(height(svg), 134 + 150 + 30 + 52)
})

test('bad data is refused with its path', () => {
  const errors = (data) => errorsFor(spec(data)).join('\n')
  assert.match(errors([1, 2]), /data: expected an object/)
  assert.match(errors({ values: [1, 2], bin: 3 }), /data\.bin: unknown key; valid keys are values, bins/)
  assert.match(errors({ values: [1, '2', null] }), /data\.values\[1\]: expected a finite number.*\n.*data\.values\[2\]/)
  assert.match(errors({ values: [1] }), /data\.values: expected an array of 2 or more numbers/)
  for (const bins of [0, 31, 2.5]) assert.match(errors({ values: [1, 2], bins }), /data\.bins: expected a whole number from 1 to 30/)
})

test('values that cannot be labelled are refused', () => {
  const errors = (values) => errorsFor(spec({ values })).join('\n')
  assert.match(errors([0.0001, 0.0002]), /too close together/)
  assert.match(errors([1e14, 1e14 + 1]), /differ by too little/)
})

stress('histogram', {
  'histogram-one-value.fail.json': /data\.values: expected an array of 2 or more numbers, received an array of 1/,
  'histogram-too-close.fail.json': /data\.values: the values are too close together to label the bins/,
  'histogram-too-many-bins.fail.json': /data\.bins: expected a whole number from 1 to 30, received 31/,
  'histogram-too-wide.fail.json': /data: the values are too wide for the axis/,
})
