// Shared by the chart tests: render a spec and read its marks back from the SVG.
import assert from 'node:assert/strict'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mjs'
import { render } from '../plugin/skills/svg-charts/scripts/lib/card.mjs'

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

// The whole spec of a case in test/stress/<type>.mjs, which leaves out what does not matter to it.
export const stressSpec = (type, name, { fails, ...spec }) => ({ type, title: name, source: 'sample data', ...spec })
