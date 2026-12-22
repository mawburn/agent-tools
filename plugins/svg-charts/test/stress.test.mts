// Runs the cases in test/stress/<type>.mts. Each must render, or fail with the message it gives as `fails`.
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mts'
import { errorsFor, stressSpec, type StressCases } from './helpers.mts'

const files = readdirSync(join(import.meta.dirname, 'stress')).sort()
assert.deepEqual(files, Object.keys(charts).map((type) => `${type}.mts`).sort(), 'one case table per chart type')

for (const type of Object.keys(charts)) {
  const { default: cases }: { default: StressCases } = await import(`./stress/${type}.mts`)
  for (const [name, entry] of Object.entries(cases)) {
    test(`stress: ${type} ${name}`, () => assert.match(errorsFor(stressSpec(type, name, entry)).join('\n'), entry.fails ?? /^$/))
  }
}
