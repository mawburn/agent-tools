// Shared by the chart tests: render a spec and read its marks back from the SVG.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import * as charts from '../skills/svg-charts/scripts/charts/index.mjs'
import { render } from '../skills/svg-charts/scripts/lib/card.mjs'

const stressDir = join(import.meta.dirname, 'stress')

// A spec builder for one type: spec(data, extra keys).
export const specFor = (type) => (data, extra) => ({ type, title: 'T', source: 'sample data', data, ...extra })

export const errorsFor = (input) => render(input, charts).errors ?? []

export function svgFor(input) {
  const { svg, errors } = render(input, charts)
  assert.equal(errors, undefined)
  return svg
}

const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]))
// The attributes of every tag that matches a global pattern.
export const marks = (svg, pattern) => [...svg.matchAll(pattern)].map(([tag]) => attributes(tag))
// Each text of a style with its attributes and `value`, still escaped.
export const labels = (svg, style) =>
  [...svg.matchAll(new RegExp(`(<text class="${style}"[^>]*>)([^<]*)</text>`, 'g'))].map((m) => ({ ...attributes(m[1]), value: m[2] }))
export const texts = (svg, style) => labels(svg, style).map((label) => label.value)
export const baselines = (svg, style) => labels(svg, style).map((label) => Number(label.y))
export const height = (svg) => Number(svg.match(/viewBox="0 0 720 ([\d.]+)"/)[1])

// Every test/stress/<type>-*.json must render, or fail as `failures` says when it is named *.fail.json.
export function stress(type, failures = {}) {
  const names = readdirSync(stressDir).filter((file) => file.startsWith(`${type}-`))
  assert.deepEqual(names.filter((name) => name.endsWith('.fail.json')), Object.keys(failures).sort())
  for (const name of names) {
    test(`stress: ${name}`, () => {
      const { svg, errors } = render(JSON.parse(readFileSync(join(stressDir, name), 'utf8')), charts)
      if (name.endsWith('.fail.json')) {
        assert.equal(svg, undefined)
        assert.match(errors.join('\n'), failures[name])
      } else {
        assert.equal(errors, undefined)
      }
    })
  }
}
