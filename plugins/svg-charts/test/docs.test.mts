// The documents an agent and a user read must know every type, with the limits that the code enforces.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mts'
import { errorsFor, specFor } from './helpers.mts'

const read = (path: string) => readFileSync(join(import.meta.dirname, '..', path), 'utf8')
// Breaks every limit of every type, so the messages state them.
const empty = { x: [], series: [], rows: [], values: [], bins: 0 }
const UNIT: Record<string, string> = { 'data': ' rows', 'data.rows': ' rows', 'data.series': ' series', 'data.x': ' points', 'data.values': '', 'data.bins': '' }

for (const type of Object.keys(charts)) {
  test(`the documents describe ${type}`, () => {
    const row = read('plugin/skills/svg-charts/SKILL.md').split('\n').find((line) => line.includes(`| \`${type}\` |`))
    assert.ok(row, 'has a row in SKILL.md')
    const limits = [...errorsFor(specFor(type)(empty)).join('\n').matchAll(/^(data[.\w]*): .*?(\d+) (?:to (\d+)|or more)\b/gm)]
    assert.ok(limits.length, 'has a limit')
    for (const [, path, min, max] of limits) assert.match(row, new RegExp(max ? `\\b${min}-${max}${UNIT[path]}\\b` : `\\b${min} or more\\b`), path)
    assert.ok(read('README.md').includes(`examples/${type}.svg`), 'is in the README')
  })
}
