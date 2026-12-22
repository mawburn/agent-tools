// Stat tile geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { baselines, errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('stats')
const tile = (from, to, better = 'up', extra) => ({ label: 'x', from, to, better, ...extra })

const rects = (svg, name) => marks(svg, new RegExp(`<rect class="${name}"[^>]*/>`, 'g'))
const box = ({ x, y, width, height }) => [+x, +y, +width, +height]
const at = (svg, style) => labels(svg, style).filter((t) => t.value !== 'sample data').map((t) => [Number(t.x), Number(t.y), t.value])
const tints = (svg, name) => rects(svg, name).map((r) => r.style.match(/^fill:var\(--(\w+)\)/)[1])
const three = [tile(3, 4), tile(3, 4), tile(3, 4)]

test('one, two and three tiles share the width', () => {
  // The card is 720 wide with 28px sides, and the gap is 16. Title alone: tiles start at 90.
  const boxes = (n) => rects(svgFor(spec(three.slice(0, n))), 'tile').map(box)
  assert.deepEqual(boxes(1), [[28, 90, 664, 112]])
  assert.deepEqual(boxes(2), [[28, 90, 324, 112], [368, 90, 324, 112]])
  assert.deepEqual(boxes(3), [[28, 90, 210.7, 112], [254.7, 90, 210.7, 112], [481.3, 90, 210.7, 112]])
  assert.equal(height(svgFor(spec(three))), 90 + 112 + 18 + 52)
})

test('label, value, origin and pill sit in their places, in input order', () => {
  const data = [
    { label: 'Deaths', from: 2.4, to: 1.6, better: 'down' },
    { label: 'Stage', from: 6, to: 8, better: 'up' },
    { label: 'Gold', from: 1840, to: 1520, better: 'up' },
  ]
  const svg = svgFor(spec(data))
  assert.deepEqual(at(svg, 'lab'), [
    [44, 118, 'DEATHS'], [44, 186, 'from 2.4'],
    [270.7, 118, 'STAGE'], [270.7, 186, 'from 6'],
    [497.3, 118, 'GOLD'], [497.3, 186, 'from 1,840'],
  ])
  assert.deepEqual(at(svg, 'big'), [[44, 162, '1.6'], [270.7, 162, '8'], [497.3, 162, '1,520']])
  assert.deepEqual(rects(svg, 'tab').map(box), [[44, 90, 28, 3], [270.7, 90, 28, 3], [497.3, 90, 28, 3]])
  // "33% better" is 10 mono characters of 12px, 73.8px; the arrow takes 14 and the sides 20. It ends 14px inside.
  assert.deepEqual(rects(svg, 'pillbox').map(box).slice(0, 2), [[116.9, 171, 107.8, 21], [343.6, 171, 107.8, 21]])
  assert.deepEqual(at(svg, 'pill').slice(0, 2), [[126.9, 185.5, '▼'], [140.9, 185.5, '33% better']])
  assert.deepEqual(texts(svg, 'pill'), ['▼', '33% better', '▲', '33% better', '▼', '17% worse'])
  assert.match(svg, /<desc>Deaths 2\.4 to 1\.6 \(down 33%, better\), Stage 6 to 8 \(up 33%, better\), Gold 1,840 to 1,520 \(down 17%, worse\)<\/desc>/)
})

test('tiles are tinted by outcome, and only the arrow takes the colour', () => {
  const svg = svgFor(spec([tile(1, 2, 'down'), tile(2, 1, 'down'), tile(5, 5)]))
  for (const name of ['tile', 'tab', 'pillbox']) assert.deepEqual(tints(svg, name), ['purple', 'mint', 'ink'], name)
  assert.deepEqual(labels(svg, 'pill').map((t) => [t.value, t.style]), [
    ['▲', 'fill:var(--purple)'], ['100% worse', undefined],
    ['▼', 'fill:var(--mint)'], ['50% better', undefined],
    ['no change', undefined],
  ])
})

test('equal values have no arrow and no judgement', () => {
  const svg = svgFor(spec([tile(7, 7, 'down')]))
  assert.deepEqual(texts(svg, 'pill'), ['no change'])
  // 9 characters, 66.5px, and 20 for the sides: 692 - 14 - 86.5.
  assert.deepEqual(rects(svg, 'pillbox').map(box), [[591.5, 171, 86.5, 21]])
  assert.match(svg, /<desc>x 7 to 7 \(no change\)<\/desc>/)
})

test('a change from zero is absolute, with the unit of its own tile', () => {
  const svg = svgFor(spec([tile(0, 1200, 'up', { unit: 'ms' }), tile(100, 0, 'down', { unit: '%' })]))
  assert.deepEqual(texts(svg, 'big'), ['1,200 ms', '0%'])
  assert.deepEqual(texts(svg, 'lab').filter((t) => t.startsWith('from')), ['from 0 ms', 'from 100%'])
  assert.deepEqual(texts(svg, 'pill'), ['▲', '1,200 ms better', '▼', '100% better'])
})

test('one tile without room moves every pill under "from", and the tiles grow together', () => {
  const svg = svgFor(spec([tile(3, 4), tile(1000000, 900000, 'up', { unit: 'ms' }), tile(3, 4)]))
  assert.deepEqual(rects(svg, 'tile').map((r) => Number(r.height)), [137, 137, 137])
  assert.deepEqual(rects(svg, 'pillbox').map((r) => [+r.x, +r.y]), [[44, 196], [270.7, 196], [497.3, 196]])
  assert.deepEqual(baselines(svg, 'pill'), Array(6).fill(210.5))
  assert.equal(height(svg), 90 + 137 + 18 + 52)
})

test('a long label takes two lines before it is shortened, and lowers every tile alike', () => {
  const label = 'Median time spent waiting for the database'
  const svg = svgFor(spec([tile(3, 4, 'up', { label }), tile(3, 4), tile(3, 4)]))
  assert.deepEqual(at(svg, 'lab').slice(0, 2), [[44, 118, 'MEDIAN TIME SPENT WAITING'], [44, 132, 'FOR THE DATABASE']])
  assert.deepEqual(baselines(svg, 'big'), [176, 176, 176])
  assert.deepEqual(rects(svg, 'tile').map((r) => Number(r.height)), [126, 126, 126])
  assert.equal(rects(svg, 'pillbox')[0].y, '185')

  const longer = svgFor(spec([tile(3, 4, 'up', { label: `${label} server replica to answer a query` }), tile(3, 4), tile(3, 4)]))
  const lines = texts(longer, 'lab').slice(0, 3)
  assert.equal(lines[0], 'MEDIAN TIME SPENT WAITING')
  assert.match(lines[1], /^FOR THE DATABASE.*…$/)
  assert.equal(lines[2], 'from 3')
})

test('all values step down together when one does not fit', () => {
  const svg = svgFor(spec([tile(1e12, 2e12), tile(3, 4), tile(3, 4)]))
  assert.deepEqual(texts(svgFor(spec([tile(1e12, 2e12)])), 'big'), ['2,000,000,000,000'])
  assert.deepEqual(texts(svg, 'big'), [])
  assert.deepEqual(texts(svg, 'num'), ['2,000,000,000,000', '4', '4'])
})

test('what cannot be shown says which key to change', () => {
  const errors = (data, extra) => errorsFor(spec(data, extra)).join('\n')
  assert.match(errors([tile(1, 2)], { unit: 'ms' }), /^unit: .*set unit on each tile/)
  assert.match(errors([tile(1, 2, 'higher')]), /data\[0\]\.better: expected "up" or "down", received "higher"/)
  assert.match(errors([tile(-1, 2)]), /data\[0\]\.from: expected a finite number, 0 or more/)
  assert.match(errors([tile(1, undefined)]), /data\[0\]\.to: expected a finite number, 0 or more, received nothing/)
  assert.match(errors([tile(1, 2, 'up', { unit: 5 })]), /data\[0\]\.unit: expected a non-empty string/)
  assert.match(errors([tile(1, 2, 'up', { change: 1 })]), /data\[0\]\.change: unknown key/)
  assert.match(errors([]), /data: expected an array of 1 to 3 tiles/)
  assert.match(errors([tile(1, 1e15, 'up', { unit: 'requests' }), ...three.slice(1)]), /data\[0\]\.to: too wide for its tile/)
  assert.match(errors([tile(1e15, 1, 'up', { unit: 'requests per hour' }), ...three.slice(1)]), /data\[0\]\.from: too wide for its tile/)
  assert.match(errors([tile(0.000001, 1e9), ...three.slice(1)]), /data\[0\]: the change from "from" to "to" is too wide/)
})

stress('stats', {
  'stats-label-collision.fail.json': /data\[0\]\.label and data\[1\]\.label: both shorten to/,
  'stats-negative.fail.json': /data\[0\]\.from: expected a finite number, 0 or more, received -1/,
  'stats-shared-unit.fail.json': /unit: .*set unit on each tile/,
  'stats-too-many.fail.json': /data: expected an array of 1 to 3 tiles, received an array of 4/,
  'stats-too-wide.fail.json': /data\[0\]\.to: too wide for its tile/,
})
