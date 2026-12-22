// Every check adds to one list, so that a single run reports everything that is wrong with a spec.
import type { Chart, Charts } from './card.mts'

const KEYS = ['type', 'title', 'source', 'data', 'kicker', 'subtitle', 'callout', 'unit'] as const

// The keys that every chart shares.
export interface Spec {
  title: string
  source: string
  kicker?: string
  subtitle?: string
  unit?: string
  callout?: { value: string; label: string }
}

// T as a check returns it: every part that was refused, and so reported, is undefined.
export type Checked<T> =
  | (T extends readonly (infer Item)[] ? Checked<Item>[] : T extends object ? { [Key in keyof T]: Checked<T[Key]> } : T)
  | undefined

// The `data` of the charts that compare several series.
export interface Table {
  series: string[]
  rows: { path: string; label: string; values: number[] }[]
}

type Limits = [min: number, max: number]

// Larger numbers lose their last digits in JSON, have no label that fits, and could overflow a scale.
const LARGEST = 1e15

// Characters that XML 1.0 cannot hold, lone surrogates included.
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u

function show(value: unknown) {
  if (value === undefined) return 'nothing'
  if (Array.isArray(value)) return `an array of ${value.length}`
  if (value !== null && typeof value === 'object') return 'an object'
  if (typeof value === 'number') return String(value)
  const json = JSON.stringify(value)
  return json.length > 60 ? `${json.slice(0, 57)}..."` : json
}

function validator() {
  const errors: string[] = []
  const fail = (path: string, expected: string, value: unknown): undefined => {
    errors.push(`${path}: expected ${expected}, received ${show(value)}`)
  }
  return {
    errors,
    fail,
    object<Key extends string>(value: unknown, path: string, keys: readonly Key[]): { [K in Key]?: unknown } | undefined {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return fail(path || 'spec', 'an object', value)
      }
      for (const key of Object.keys(value)) {
        if (!(keys as readonly string[]).includes(key)) errors.push(`${path ? `${path}.` : ''}${key}: unknown key; valid keys are ${keys.join(', ')}`)
      }
      return value
    },
    list(value: unknown, path: string, min: number, max: number, noun: string): unknown[] | undefined {
      // An array of the wrong length is still returned, so that its rows are checked in the same run.
      const size = max === Infinity ? `${min} or more` : min === max ? min : `${min} to ${max}`
      if (!Array.isArray(value) || value.length < min || value.length > max) fail(path, `an array of ${size} ${noun}`, value)
      return Array.isArray(value) ? value : undefined
    },
    // Returns the text as SVG will show it: tabs and newlines are spaces, and runs of spaces are one.
    text(value: unknown, path: string): string | undefined {
      if (typeof value !== 'string') return fail(path, 'a non-empty string', value)
      const bad = value.match(NOT_XML)
      if (bad) {
        const code = bad[0].codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')
        errors.push(`${path}: expected only characters that XML allows, received U+${code}`)
        return
      }
      const clean = value.replace(/[\t\n\r ]+/g, ' ').replace(/^ | $/g, '')
      // Spaces, format characters and blank braille draw nothing, so text made only of them is empty.
      return /[^\s\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u.test(clean) ? clean : fail(path, 'a non-empty string', value)
    },
    // `positive` leaves out 0 as well.
    number(value: unknown, path: string, { min = -Infinity, positive = false } = {}): number | undefined {
      const finite = typeof value === 'number' && Number.isFinite(value)
      if (finite && Math.abs(value) > LARGEST) return fail(path, 'a number no larger than 1e15; use a larger unit (thousands, millions)', value)
      if (finite && value >= min && !(positive && value <= 0)) return value
      if (positive) return fail(path, 'a finite number above 0', value)
      return fail(path, min === 0 ? 'a finite number, 0 or more' : 'a finite number', value)
    },
    integer(value: unknown, path: string, min: number, max: number): number | undefined {
      return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : fail(path, `a whole number from ${min} to ${max}`, value)
    },
    choice<Option extends string>(value: unknown, path: string, options: Option[]): Option | undefined {
      return options.find((option) => option === value) ?? fail(path, options.map((o) => JSON.stringify(o)).join(' or '), value)
    },
    // Names that a legend tells apart, so no two may be the same.
    names(value: unknown, path: string, min: number, max: number): Checked<string[]> {
      const names = this.list(value, path, min, max, 'names')?.map((name, i) => this.text(name, `${path}[${i}]`))
      names?.forEach((name, i) => {
        if (name !== undefined && names.indexOf(name) !== i) errors.push(`${path}[${i}]: the name ${show(name)} is used twice`)
      })
      return names
    },
    // One number of 0 or more per series: { series: [names], rows: [{ label, values }] }.
    table(value: unknown, seriesLimits: Limits, rowLimits: Limits): Checked<Table> {
      const data = this.object(value, 'data', ['series', 'rows'])
      if (!data) return
      const series = this.names(data.series, 'data.series', ...seriesLimits)
      const rows = this.list(data.rows, 'data.rows', ...rowLimits, 'rows')?.map((item, i) => {
        const path = `data.rows[${i}]`
        const row = this.object(item, path, ['label', 'values'])
        if (!row) return
        const size = series?.length
        if (Array.isArray(row.values) && size !== undefined && row.values.length !== size) {
          fail(`${path}.values`, `an array of ${size}, one per series`, row.values)
        }
        const values = Array.isArray(row.values) ? row.values : fail(`${path}.values`, 'an array of numbers', row.values)
        return {
          path,
          label: this.text(row.label, `${path}.label`),
          values: values?.map((n, j) => this.number(n, `${path}.values[${j}]`, { min: 0 })),
        }
      })
      return { series, rows }
    },
  }
}

export type Validator = ReturnType<typeof validator>

type Reading =
  | { errors: string[]; checked?: undefined }
  | { errors?: undefined; checked: { chart: Chart<unknown>; spec: Spec; data: unknown } }

// Checks the keys that every chart shares, then hands `data` to the chart type.
export function readSpec(raw: unknown, charts: Charts): Reading {
  const v = validator()
  const top = v.object(raw, '', KEYS)
  if (!top) return { errors: v.errors }

  const types = Object.keys(charts)
  const chart = typeof top.type === 'string' && types.includes(top.type) ? charts[top.type] : undefined
  if (!chart) v.errors.push(`type: unknown type, received ${show(top.type)}; available types: ${types.join(', ')}`)

  const optional = (value: unknown, path: string) => (value === undefined ? undefined : v.text(value, path))
  const spec: NonNullable<Checked<Spec>> = {
    title: v.text(top.title, 'title'),
    source: v.text(top.source, 'source'),
    kicker: optional(top.kicker, 'kicker'),
    subtitle: optional(top.subtitle, 'subtitle'),
    unit: optional(top.unit, 'unit'),
  }
  if (top.callout !== undefined) {
    const callout = v.object(top.callout, 'callout', ['value', 'label'])
    if (callout) spec.callout = { value: v.text(callout.value, 'callout.value'), label: v.text(callout.label, 'callout.label') }
  }
  let data: unknown
  if (chart) data = chart.read(top.data, v, spec)
  else if (top.data === undefined) v.fail('data', 'the chart data', top.data)

  if (!chart || v.errors.length) return { errors: v.errors }
  // With nothing refused, every required part is there.
  return { checked: { chart, spec: spec as Spec, data } }
}
