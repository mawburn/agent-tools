// Every check adds to one list, so that a single run reports everything that is wrong with a spec.
const KEYS = ['type', 'title', 'source', 'data', 'kicker', 'subtitle', 'callout', 'unit']

// Larger numbers lose their last digits in JSON, have no label that fits, and could overflow a scale.
const LARGEST = 1e15

// Characters that XML 1.0 cannot hold, lone surrogates included.
const NOT_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u

function show(value) {
  if (value === undefined) return 'nothing'
  if (Array.isArray(value)) return `an array of ${value.length}`
  if (value !== null && typeof value === 'object') return 'an object'
  if (typeof value === 'number') return String(value)
  const json = JSON.stringify(value)
  return json.length > 60 ? `${json.slice(0, 57)}..."` : json
}

function validator() {
  const errors = []
  const fail = (path, expected, value) => {
    errors.push(`${path}: expected ${expected}, received ${show(value)}`)
  }
  return {
    errors,
    fail,
    object(value, path, keys) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return fail(path || 'spec', 'an object', value)
      }
      for (const key of Object.keys(value)) {
        if (!keys.includes(key)) errors.push(`${path ? `${path}.` : ''}${key}: unknown key; valid keys are ${keys.join(', ')}`)
      }
      return value
    },
    list(value, path, min, max, noun) {
      // An array of the wrong length is still returned, so that its rows are checked in the same run.
      const size = max === Infinity ? `${min} or more` : min === max ? min : `${min} to ${max}`
      if (!Array.isArray(value) || value.length < min || value.length > max) fail(path, `an array of ${size} ${noun}`, value)
      return Array.isArray(value) ? value : undefined
    },
    // Returns the text as SVG will show it: tabs and newlines are spaces, and runs of spaces are one.
    text(value, path) {
      if (typeof value !== 'string') return fail(path, 'a non-empty string', value)
      const bad = value.match(NOT_XML)
      if (bad) {
        const code = bad[0].codePointAt(0).toString(16).toUpperCase().padStart(4, '0')
        errors.push(`${path}: expected only characters that XML allows, received U+${code}`)
        return
      }
      const clean = value.replace(/[\t\n\r ]+/g, ' ').replace(/^ | $/g, '')
      // Spaces, format characters and blank braille draw nothing, so text made only of them is empty.
      return /[^\s\p{Cf}\p{Default_Ignorable_Code_Point}\u2800]/u.test(clean) ? clean : fail(path, 'a non-empty string', value)
    },
    // `positive` leaves out 0 as well.
    number(value, path, { min = -Infinity, positive = false } = {}) {
      if (Number.isFinite(value) && Math.abs(value) > LARGEST) return fail(path, 'a number no larger than 1e15; use a larger unit (thousands, millions)', value)
      if (Number.isFinite(value) && value >= min && !(positive && value <= 0)) return value
      if (positive) return fail(path, 'a finite number above 0', value)
      return fail(path, min === 0 ? 'a finite number, 0 or more' : 'a finite number', value)
    },
    integer(value, path, min, max) {
      return Number.isInteger(value) && value >= min && value <= max ? value : fail(path, `a whole number from ${min} to ${max}`, value)
    },
    choice(value, path, options) {
      return options.includes(value) ? value : fail(path, options.map((o) => JSON.stringify(o)).join(' or '), value)
    },
    // Names that a legend tells apart, so no two may be the same.
    names(value, path, min, max) {
      const names = this.list(value, path, min, max, 'names')?.map((name, i) => this.text(name, `${path}[${i}]`))
      names?.forEach((name, i) => {
        if (name !== undefined && names.indexOf(name) !== i) errors.push(`${path}[${i}]: the name ${show(name)} is used twice`)
      })
      return names
    },
    // One number of 0 or more per series: { series: [names], rows: [{ label, values }] }. Limits are [min, max].
    table(value, seriesLimits, rowLimits) {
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

// Checks the keys that every chart shares, then hands `data` to the chart type.
export function readSpec(raw, charts) {
  const v = validator()
  const top = v.object(raw, '', KEYS)
  if (!top) return { errors: v.errors }

  const types = Object.keys(charts)
  const chart = types.includes(top.type) ? charts[top.type] : undefined
  if (!chart) v.errors.push(`type: unknown type, received ${show(top.type)}; available types: ${types.join(', ')}`)

  const optional = (value, path) => (value === undefined ? undefined : v.text(value, path))
  const spec = {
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
  let data
  if (chart) data = chart.read(top.data, v, spec)
  else if (top.data === undefined) v.fail('data', 'the chart data', top.data)

  return { errors: v.errors, chart, spec, data }
}
