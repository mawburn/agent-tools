// Line geometry, read back from the SVG and compared with values worked out by hand, plus the stress specs.
import assert from 'node:assert/strict'
import test from 'node:test'
import { baselines, errorsFor, height, labels, marks, specFor, stress, svgFor, texts } from './helpers.mjs'

const spec = specFor('line')
const r1 = (n) => Math.round(n * 10) / 10
const data = (...series) => ({
  x: series[0].map((_, i) => `p${i}`),
  series: series.map((values, i) => ({ name: ['main', 'branch'][i], values })),
})
const lineMarks = (svg) => marks(svg, /<polyline [^>]*\/>/g)
const points = (svg) => lineMarks(svg).map((line) => line.points.split(' ').map((p) => p.split(',').map(Number)))
const dots = (svg) => marks(svg, /<circle [^>]*r="5"[^>]*\/>/g).map((c) => [Number(c.cx), Number(c.cy)])
const area = (svg) => svg.match(/<path d="([^"]*)" fill="url\(#la\)"/)[1]
const connectors = (svg) => marks(svg, /<path [^>]*stroke-width="1.5"[^>]*\/>/g).map((p) => p.d)

// With a title only, the plot runs from y 90 to 244. Tick labels up to "100" are 3 mono characters:
// 3 * 0.586 * 1.05 * 11 = 20.3, so a 21px column and gridlines from 28 + 21 + 10 = 59; points start 10 further in.
// "main" in the 12.5px sans and "100" in the 15px serif set where the last point is.
test('points are placed by their value and spread evenly from the first to the last', () => {
  const svg = svgFor(spec(data([0, 100, 50])))
  const [line] = points(svg)
  assert.deepEqual(line.map(([, y]) => y), [244, 90, 167])
  const [[x0], [x1], [x2]] = line
  assert.equal(x0, 69)
  assert.ok(Math.abs(x1 - (x0 + x2) / 2) <= 0.051)
  const [name] = labels(svg, 'row')
  const [amount] = labels(svg, 'num')
  // The last point is 18 before the name, and the name column, 8px and the value column end at the padding.
  assert.equal(Number(name.x), x2 + 18)
  assert.equal(Number(amount.x), 692)
  assert.equal(x2, 692 - Number(amount['data-max']) - 8 - Number(name['data-max']) - 18)
  // "50" in the 15px serif: (663 + 702) * 1.05 * 15 / 1000 = 21.5.
  assert.equal(Number(amount['data-max']), 22)
  assert.deepEqual(dots(svg), [[x2, 167]])
  assert.equal(area(svg), `M69,244 L69,244 ${x1},90 ${x2},167 L${x2},244Z`)
  assert.deepEqual(baselines(svg, 'row'), [172])
  assert.deepEqual(baselines(svg, 'num'), [172])
  assert.deepEqual(labels(svg, 'lab').filter((l) => l.y === '264').map((l) => l.value), ['p0', 'p1', 'p2'])
  assert.deepEqual(labels(svg, 'lab').filter((l) => l.y === '264').map((l) => Number(l.x)), [x0, x1, x2])
  assert.equal(height(svg), 90 + 154 + 32 + 30 + 22)
})

test('the comparison is thin sky and drawn first; the lead is thick glowing mint with the only area', () => {
  const svg = svgFor(spec(data([0, 100], [50, 25])))
  const [main, branch] = lineMarks(svg)
  assert.deepEqual([main.style, main['stroke-width'], main.filter], ['stroke:var(--sky)', '2', undefined])
  assert.deepEqual([branch.style, branch['stroke-width'], branch.filter], ['stroke:var(--mint)', '3', 'url(#gl)'])
  assert.deepEqual(points(svg).map((line) => line.map(([, y]) => y)), [[244, 90], [167, 205.5]])
  assert.match(area(svg), /,167 [\d.]+,205\.5 L/)
  assert.equal(area(svg).match(/M[\d.]+,(\d+)/)[1], '244')
  // Ends 115px apart: each label is level with its dot and needs no connector.
  assert.deepEqual(baselines(svg, 'row'), [95, 210.5])
  assert.deepEqual(connectors(svg), [])
})

test('with negative values the area and the solid line are at zero', () => {
  const svg = svgFor(spec(data([50, -50])))
  assert.deepEqual(points(svg)[0].map(([, y]) => y), [90, 244])
  assert.match(area(svg), /^M[\d.]+,167 .* L[\d.]+,167Z$/)
  assert.match(svg, /<path class="hair" d="M[\d.]+ 167\.5H[\d.]+"\/>/)
  assert.match(svg, /<stop offset="0\.5" style="stop-color:var\(--mint\);stop-opacity:0"\/>/)
  assert.deepEqual(texts(svg, 'num'), ['−50'])
})

test('end labels that are too close move apart around their middle, in the order of their lines', () => {
  // Ends at y 167 (main) and 168.5 (branch): middle 167.75, so centres 158.8 and 176.8.
  const svg = svgFor(spec(data([100, 50], [0, 49])))
  assert.deepEqual(texts(svg, 'row'), ['main', 'branch'])
  assert.deepEqual(baselines(svg, 'row'), [163.8, 181.8])
  assert.deepEqual(baselines(svg, 'num'), [163.8, 181.8])
  const end = dots(svg)[0][0]
  const [from, to] = [end + 6, end + 15].map(r1)
  assert.deepEqual(connectors(svg), [`M${from} 167L${to} 158.8`, `M${from} 168.5L${to} 176.8`])
  // The higher line takes the higher label, whichever series it is.
  assert.deepEqual(texts(svgFor(spec(data([0, 49], [100, 50]))), 'row'), ['branch', 'main'])
})

test('moved labels stay inside the plot at the bottom and at the top', () => {
  assert.deepEqual(baselines(svgFor(spec(data([100, 0], [50, 0]))), 'row'), [231, 249])
  assert.deepEqual(baselines(svgFor(spec(data([0, 100], [50, 100]))), 'row'), [95, 113])
})

test('flat lines keep their glow and area: both regions are in chart coordinates', () => {
  const svg = svgFor(spec(data([5, 5])))
  assert.match(svg, /<filter id="gl" filterUnits="userSpaceOnUse" x="0" y="70" width="720" height="194">/)
  assert.match(svg, /<linearGradient id="la" gradientUnits="userSpaceOnUse" x1="0" y1="90" x2="0" y2="244">/)
})

test('units and every value are written out', () => {
  const svg = svgFor(spec(data([1500, 2000], [1, 3]), { unit: 'ms' }))
  assert.deepEqual(texts(svg, 'num'), ['2,000 ms', '3 ms'])
  assert.match(svg, /<desc>main: p0 1,500 ms, p1 2,000 ms; branch: p0 1 ms, p1 3 ms<\/desc>/)
})

test('x labels may repeat', () => {
  assert.equal(errorsFor(spec({ x: ['a', 'a'], series: [{ name: 's', values: [1, 2] }] })).length, 0)
})

test('validation names the key and the problem', () => {
  const bad = { x: ['a', ''], series: [{ name: 's', values: [1] }, { name: 's', values: [1, '2'], colour: 1 }], y: 1 }
  const errors = errorsFor(spec(bad)).join('\n')
  for (const part of [/data\.y: unknown key/, /data\.x\[1\]: expected a non-empty string/, /data\.series\[0\]\.values: expected an array of 2, one per x label/,
    /data\.series\[1\]\.values\[1\]: expected a finite number/, /data\.series\[1\]\.colour: unknown key/, /data\.series\[1\]\.name: expected a name that differs/]) {
    assert.match(errors, part)
  }
  assert.match(errorsFor(spec({ x: ['a'], series: [] })).join('\n'), /data\.x: expected an array of 2 to 60 labels[\s\S]*data\.series: expected an array of 1 to 2 series/)
  assert.match(errorsFor(spec({ x: ['a', 'b'], series: [null, { name: 's', values: 3 }] })).join('\n'), /data\.series\[0\]: expected an object[\s\S]*values: expected an array of numbers/)
  assert.match(errorsFor(spec([])).join('\n'), /data: expected an object/)
})

stress('line', {
  'line-name-collision.fail.json': /both shorten to/,
  'line-too-many.fail.json': /data\.x: expected an array of 2 to 60 labels/,
  'line-unit-too-wide.fail.json': /too wide for the axis/,
})
