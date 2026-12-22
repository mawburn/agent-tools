// Shared by the chart tests: render a spec and read its marks back from the SVG.
import assert from 'node:assert/strict'
import * as charts from '../plugin/skills/svg-charts/scripts/charts/index.mts'
import { render } from '../plugin/skills/svg-charts/scripts/lib/card.mts'
import type { Style } from '../plugin/skills/svg-charts/scripts/lib/theme.mts'

// A spec builder for one type: spec(data, extra keys).
export const specFor = (type: string) => (data: unknown, extra?: object) => ({ type, title: 'T', source: 'sample data', data, ...extra })

export const errorsFor = (input: unknown) => render(input, charts).errors ?? []

export function svgFor(input: unknown) {
  const { svg, errors } = render(input, charts)
  assert.equal(errors, undefined)
  return svg!
}

const attributes = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]))
// The attributes of every tag that matches a global pattern.
export const marks = (svg: string, pattern: RegExp) => [...svg.matchAll(pattern)].map(([tag]) => attributes(tag))
// Each text of a style with its attributes and `value`, still escaped.
export const labels = (svg: string, style: Style): Record<string, string>[] =>
  [...svg.matchAll(new RegExp(`(<text class="${style}"[^>]*>)([^<]*)</text>`, 'g'))].map((m) => ({ ...attributes(m[1]), value: m[2] }))
export const texts = (svg: string, style: Style) => labels(svg, style).map((label) => label.value)
export const baselines = (svg: string, style: Style) => labels(svg, style).map((label) => Number(label.y))
export const height = (svg: string) => Number(svg.match(/viewBox="0 0 720 ([\d.]+)"/)![1])

// A case in test/stress/<type>.mts: a spec without what does not matter to it. `fails` is the message it must fail with.
interface StressCase {
  fails?: RegExp
  title?: string
  source?: string
  kicker?: string
  subtitle?: string
  unit?: string
  callout?: { value: string; label: string }
  data: unknown
}
export type StressCases = Record<string, StressCase>

// The whole spec of a stress case.
export const stressSpec = (type: string, name: string, { fails, ...spec }: StressCase) => ({ type, title: name, source: 'sample data', ...spec })
