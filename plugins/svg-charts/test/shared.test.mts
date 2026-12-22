// The parts that several chart types share: axes, percentages, legends, tables and label columns.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mts'
import { render, type Chart } from '../plugin/skills/svg-charts/scripts/lib/card.mts'
import { change, percent } from '../plugin/skills/svg-charts/scripts/lib/format.mts'
import { xLabels, yAxis } from '../plugin/skills/svg-charts/scripts/lib/plot.mts'
import { axis } from '../plugin/skills/svg-charts/scripts/lib/scale.mts'
import { createText, shorten } from '../plugin/skills/svg-charts/scripts/lib/text.mts'
import { baselines, errorsFor, height, marks, specFor, svgFor, texts } from './helpers.mts'

test('an axis has round steps and always contains the data and zero', () => {
  assert.deepEqual(axis([0.7, 3.4]).ticks, [0, 1, 2, 3, 4])
  assert.deepEqual(axis([36, 66]).ticks, [0, 20, 40, 60, 80])
  assert.deepEqual(axis([0.1, 0.3]).ticks, [0, 0.1, 0.2, 0.3])
  assert.deepEqual(axis([-5, 10]).ticks, [-5, 0, 5, 10])
  assert.deepEqual(axis([-8, -3]).ticks, [-8, -6, -4, -2, 0])
  assert.deepEqual(axis([0, 0]).ticks, [0, 0.5, 1])
  assert.deepEqual(axis([0, 1, 2], { whole: true }).ticks, [0, 1, 2])
  for (const values of [[1e15], [3e-9], [-1e6, 0.001], [99.999, 100.001]]) {
    const { lo, hi, at } = axis(values)
    for (const value of [0, ...values]) assert.ok(at(value) >= 0 && at(value) <= 1, `${value} in ${lo} to ${hi}`)
  }
})

test('a number too large to draw is refused by every type', () => {
  const huge = 1e16
  const data = {
    bar: [{ label: 'a', value: huge }],
    line: { x: ['a', 'b'], series: [{ name: 's', values: [-huge, huge] }] },
    paired: { series: ['a', 'b'], rows: [{ label: 'r', values: [huge, 1] }] },
    stats: [{ label: 'a', from: 1, to: huge, better: 'up' }],
  }
  for (const [type, value] of Object.entries(data)) {
    assert.match(errorsFor(specFor(type)(value)).join(), /expected a number no larger than 1e15/, type)
  }
  // The most extreme change that is allowed still has a label.
  assert.equal(change(5e-324, 1e15).amount, '1,000,000,000,000,000')
})

test('percentages are only 0% and 100% when that is exact', () => {
  assert.deepEqual([0, 0.001, 0.005, 0.5, 0.996, 1].map(percent), ['0%', '<1%', '1%', '50%', '>99%', '100%'])
})

test('a change has a direction, and no percentage from zero', () => {
  assert.deepEqual(change(3.4, 2.3), { direction: -1, amount: '32%' })
  assert.deepEqual(change(2, 5), { direction: 1, amount: '150%' })
  assert.deepEqual(change(1000, 999), { direction: -1, amount: '<1%' })
  assert.deepEqual(change(1000, 1), { direction: -1, amount: '>99%' })
  assert.deepEqual(change(5, 0), { direction: -1, amount: '100%' })
  assert.deepEqual(change(0, 5, 'ms'), { direction: 1, amount: '5 ms' })
  assert.deepEqual(change(4, 4), { direction: 0, amount: 'no change' })
})

test('axis labels thin out until they fit and stay inside the plot', () => {
  const { boxes, text } = createText()
  const items = Array.from({ length: 30 }, (_, i) => ({ x: 10 + i * 10, label: `label ${i}` }))
  xLabels(items, { y: 20, left: 0, right: 300, text, name: 'x' })
  assert.ok(boxes.length > 2 && boxes.length < 30)
  boxes.forEach((box, i) => {
    assert.ok(box.x0 >= 0 && box.x1 <= 300)
    if (i) assert.ok(box.x0 > boxes[i - 1].x1)
  })
})

test('an axis refuses values it cannot label', () => {
  const errorsFor = (values: number[]) => {
    const errors: string[] = []
    yAxis(axis(values), { top: 0, bottom: 100, left: 28, right: 692, text: createText().text, fail: (e) => errors.push(e) })
    return errors.join()
  }
  assert.equal(errorsFor([5]), '')
  assert.match(errorsFor([0.0001]), /too small/)
  assert.match(errorsFor([1e20]), /too wide/)
})

// A chart with nothing in it but the legend.
const withLegend = (names: string[], source = 'src') => {
  const legend = names.map((name) => ({ name, color: 'mint' as const }))
  const chart: Chart<unknown> = { read: () => ({}), draw: (_, { top }) => ({ body: '', bottom: top + 10, desc: 'd', defs: '', legend }) }
  const { svg, errors } = render({ type: 'x', title: 'T', source, data: {} }, { x: chart })
  assert.equal(errors, undefined)
  return svg!
}

test('a short legend shares the source line and a long one gets its own lines', () => {
  const short = withLegend(['before', 'after'])
  // Legend and source on one baseline: 90 + 10 + 30.
  assert.deepEqual(baselines(short, 'lab'), [130, 130, 130])
  assert.equal(height(short), 152)
  const long = withLegend(Array.from({ length: 6 }, (_, i) => `a rather long series name ${i}`))
  const lines = baselines(long, 'lab')
  assert.ok(new Set(lines).size > 2)
  assert.equal(texts(long, 'lab').length, 7)
  assert.equal(marks(long, /<circle [^>]*>/g).length, 6)
  // A source that shares its line wraps before the legend.
  assert.ok(height(withLegend(['before', 'after'], 'word '.repeat(18))) > height(short))
})

test('a table reports every problem with its path', () => {
  const chart: Chart<unknown> = { read: (data, v) => v.table(data, [2, 2], [1, 3]), draw: () => assert.fail('nothing to draw') }
  const errors = (data: unknown) => render({ type: 'x', title: 'T', source: 's', data }, { x: chart }).errors!.join('\n')
  const found = errors({ series: ['a', 'a'], rows: [{ label: '', values: [1] }, { label: 'b', values: [-1, 'x'] }, 4], extra: 1 })
  for (const part of [
    /data\.extra: unknown key/,
    /data\.series\[1\]: the name "a" is used twice/,
    /data\.rows\[0\]\.label: expected a non-empty string/,
    /data\.rows\[0\]\.values: expected an array of 2, one per series, received an array of 1/,
    /data\.rows\[1\]\.values\[0\]: .*0 or more, received -1/,
    /data\.rows\[1\]\.values\[1\]: .*received "x"/,
    /data\.rows\[2\]: expected an object/,
  ]) assert.match(found, part)
  assert.match(errors({ series: ['a'], rows: [] }), /data\.series: expected an array of 2 names/)
})

test('a relative path with a space in its filename keeps the filename', () => {
  assert.match(shorten('src/My Long Folder Name/Another One/report final.xlsx', 'li', 260), /…\/report final\.xlsx$/)
  assert.doesNotMatch(shorten('and/or the values that lie between 1.5 and 2.5 or so', 'li', 200), /2\.5/)
})

test('paths that shorten to the same label get the advice for paths', () => {
  const [a, b] = ['one', 'two'].map((name) => `src/features/battle/controllers/${name}/very/long/path/that/keeps/going/index.ts`)
  const rows = [a, b, 'c', 'd', 'e', 'f'].map((label) => ({ label, values: [3, 2] }))
  const tiles = [a, b, 'c'].map((label) => ({ label, from: 3, to: 2, better: 'down' }))
  for (const [type, data] of [['bar', [a, b].map((label) => ({ label, value: 3 }))], ['paired', { series: ['before', 'after'], rows }], ['stats', tiles]] as [string, unknown][]) {
    assert.match(render({ type, title: 'T', source: 's', data }, charts).errors!.join(), /near the start or the end/, type)
  }
})

test('every type has an example that renders to its stored snapshot', () => {
  const examples = join(import.meta.dirname, '../examples')
  for (const type of Object.keys(charts)) {
    const spec = JSON.parse(readFileSync(join(examples, `${type}.json`), 'utf8'))
    assert.equal(spec.type, type)
    const svg = svgFor(spec)
    assert.equal(svg, readFileSync(join(examples, `${type}.svg`), 'utf8'), type)
    assert.ok(Buffer.byteLength(svg) < 30_000, `${type} is under 30 KB`)
  }
})

test('the example in SKILL.md renders', () => {
  const skill = readFileSync(join(import.meta.dirname, '../plugin/skills/svg-charts/SKILL.md'), 'utf8')
  svgFor(JSON.parse(skill.match(/```json\n([\s\S]*?)```/)![1]))
})
