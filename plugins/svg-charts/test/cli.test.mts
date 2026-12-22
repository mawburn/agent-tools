// The command as an agent runs it: exit codes, messages, files and encodings.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import test, { after } from 'node:test'

const root = join(import.meta.dirname, '..')
const cli = join(root, 'plugin/skills/svg-charts/scripts/render.mts')
const example = join(root, 'examples/bar.json')
const dir = mkdtempSync(join(tmpdir(), 'svg-charts-test-'))
after(() => rmSync(dir, { recursive: true, force: true }))

const run = (...args: string[]) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', cwd: dir })
const good = { type: 'bar', title: 'T', source: 'sample data', data: [{ label: 'a', value: 1 }] }

let count = 0
function write(content: string | Buffer) {
  const path = join(dir, `spec-${++count}.json`)
  writeFileSync(path, content)
  return path
}

// Renders a spec given as an object or as raw file content.
function chart(input: unknown) {
  const content = typeof input === 'string' || Buffer.isBuffer(input) ? input : JSON.stringify(input)
  const output = join(dir, `chart-${count + 1}.svg`)
  const result = run(write(content), '-o', output)
  return { ...result, output, svg: existsSync(output) ? readFileSync(output, 'utf8') : undefined }
}

test('the example renders to the stored snapshot', () => {
  const output = join(dir, 'bar.svg')
  const result = run(example, '-o', output)
  assert.equal(result.status, 0, result.stderr)
  const svg = readFileSync(output, 'utf8')
  assert.equal(svg, readFileSync(join(root, 'examples/bar.svg'), 'utf8'))
  assert.ok(Buffer.byteLength(svg) < 30_000)
})

test('the machine locale does not change the output', () => {
  const input = write(JSON.stringify({ ...good, data: [{ label: 'a', value: 1234567.891 }] }))
  const outputs = ['de_DE.UTF-8', 'tr_TR.UTF-8'].map((locale) => {
    const output = join(dir, `${locale}.svg`)
    spawnSync(process.execPath, [cli, input, '-o', output], { env: { ...process.env, LANG: locale, LC_ALL: locale } })
    return readFileSync(output, 'utf8')
  })
  assert.equal(outputs[0], outputs[1])
  assert.match(outputs[0], /1,234,567\.891/)
})

test('every error is reported in one run, with its path', () => {
  const { status, stderr, output, svg } = chart({
    type: 'bar',
    title: '  ',
    colour: 'red',
    subtitle: 4,
    callout: { value: 30, note: 'x' },
    data: [{ label: '', value: '3' }, { label: 'b', value: -1 }, { value: null, extra: true }, 'row'],
  })
  assert.equal(status, 1)
  assert.equal(svg, undefined)
  assert.deepEqual(stderr.trim().split('\n'), [
    'colour: unknown key; valid keys are type, title, source, data, kicker, subtitle, callout, unit',
    'title: expected a non-empty string, received "  "',
    'source: expected a non-empty string, received nothing',
    'subtitle: expected a non-empty string, received 4',
    'callout.note: unknown key; valid keys are value, label',
    'callout.value: expected a non-empty string, received 30',
    'callout.label: expected a non-empty string, received nothing',
    'data[0].label: expected a non-empty string, received ""',
    'data[0].value: expected a finite number, 0 or more, received "3"',
    'data[1].value: expected a finite number, 0 or more, received -1',
    'data[2].extra: unknown key; valid keys are label, value',
    'data[2].label: expected a non-empty string, received nothing',
    'data[2].value: expected a finite number, 0 or more, received null',
    'data[3]: expected an object, received "row"',
    `${output} not written`,
  ])
})

test('an unknown type lists the available ones', () => {
  const { status, stderr } = chart({ ...good, type: 'pie' })
  assert.equal(status, 1)
  assert.match(stderr, /type: unknown type, received "pie"; available types: bar, donut, dumbbell/)
  for (const type of ['constructor', '__proto__']) assert.equal(chart({ ...good, type }).status, 1)
})

test('numbers JSON cannot hold, empty data and a root that is not an object are refused', () => {
  assert.match(chart('{"type":"bar","title":"T","source":"s","data":[{"label":"a","value":1e999}]}').stderr, /data\[0\]\.value: .*received Infinity/)
  assert.match(chart({ ...good, data: [] }).stderr, /data: expected an array of 1 to 20 rows, received an array of 0/)
  assert.match(chart('[1]').stderr, /spec: expected an object, received an array of 1/)
  assert.match(chart('{nope').stderr, /not valid JSON/)
})

test('rows are checked even when there are too many of them', () => {
  const data = [...Array.from({ length: 20 }, (_, i) => ({ label: `row ${i}`, value: i })), { label: '', value: 'x', zz: 1 }]
  const { status, stderr, output } = chart({ ...good, data })
  assert.equal(status, 1)
  assert.deepEqual(stderr.trim().split('\n'), [
    'data: expected an array of 1 to 20 rows, received an array of 21',
    'data[20].zz: unknown key; valid keys are label, value',
    'data[20].label: expected a non-empty string, received ""',
    'data[20].value: expected a finite number, 0 or more, received "x"',
    `${output} not written`,
  ])
})

test('text that draws nothing counts as empty', () => {
  const data = ['\u00a0', '\u200b', '\u2003', '\u3164', '\u2800', '\uFE0F'].map((label) => ({ label, value: 1 }))
  const { status, stderr } = chart({ ...good, title: '\u200b', data })
  assert.equal(status, 1)
  for (const path of ['title', ...data.map((_, i) => `data[${i}].label`)]) {
    assert.ok(stderr.includes(`${path}: expected a non-empty string`), path)
  }
})

test('the spec is never overwritten by its own chart', () => {
  const input = write(JSON.stringify(good))
  for (const output of [input, basename(input)]) {
    const result = run(input, '-o', output)
    assert.equal(result.status, 2)
    assert.match(result.stderr, /is the spec file[\s\S]*not written/)
  }
  assert.equal(readFileSync(input, 'utf8'), JSON.stringify(good))
})

test('a usage error that names an output says it was not written', () => {
  const input = write(JSON.stringify(good))
  const extra = run(input, 'extra', '-o', 'keep.svg')
  assert.equal(extra.status, 2)
  assert.match(extra.stderr, /expected one spec file, received 2: .* extra\n[\s\S]*keep\.svg not written/)
  for (const args of [[input, '--bogus', '-o', 'keep.svg'], ['-o', 'keep.svg']]) {
    assert.match(run(...args).stderr, /keep\.svg not written/, args.join(' '))
  }
})

test('a failed run leaves an existing file alone and says it was not written', () => {
  const output = join(dir, 'old.svg')
  writeFileSync(output, 'old')
  const result = run(write(JSON.stringify({ ...good, data: [] })), '-o', output)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /old\.svg not written/)
  assert.equal(readFileSync(output, 'utf8'), 'old')
})

test('wrong usage and file problems exit 2', () => {
  const input = write(JSON.stringify(good))
  for (const args of [[], [input], ['-o', 'x.svg'], [input, input, '-o', 'x.svg'], [input, '--bogus']]) {
    const result = run(...args)
    assert.equal(result.status, 2, args.join(' '))
    assert.match(result.stderr, /Usage:/)
  }
  assert.match(run('missing.json', '-o', 'x.svg').stderr, /cannot read missing\.json/)
  assert.equal(run('missing.json', '-o', 'x.svg').status, 2)
  const unwritable = run(input, '-o', join(dir, 'no-such-folder', 'x.svg'))
  assert.equal(unwritable.status, 2)
  assert.match(unwritable.stderr, /not written/)
})

test('--help explains the command', () => {
  const result = run('--help')
  assert.equal(result.status, 0)
  assert.match(result.stdout, /Usage: node render\.mts <spec\.json> -o <chart\.svg>/)
  assert.match(result.stdout, /type\s+required: bar/)
})

test('reads UTF-8 with and without a byte-order mark, and UTF-16LE', () => {
  const json = JSON.stringify({ ...good, title: 'Zürich 編集' })
  for (const content of [json, `\uFEFF${json}`, Buffer.from(`\uFEFF${json}`, 'utf16le')]) {
    const result = chart(content)
    assert.equal(result.status, 0, result.stderr)
    assert.match(result.svg!, /<title>Zürich 編集<\/title>/)
  }
  // Another encoding must not turn into replacement characters on the chart.
  assert.equal(chart(Buffer.from(json.replace('編集', ''), 'latin1')).status, 1)
})

test('text is escaped, and tabs and newlines become spaces', () => {
  const { svg, status, stderr } = chart({
    ...good,
    title: 'a < b & "c" > d',
    source: 'one\ttwo\r\nthree',
    data: [{ label: '<script>&amp;', value: 1 }],
  })
  assert.equal(status, 0, stderr)
  assert.ok(svg)
  assert.ok(svg.includes('<title>a &lt; b &amp; "c" &gt; d</title>'))
  assert.ok(svg.includes('>one two three</text>'))
  assert.ok(svg.includes('>&lt;script&gt;&amp;amp;</text>'))
  assert.ok(!svg.includes('<script'))
})

test('characters XML does not allow are rejected', () => {
  for (const bad of ['\u0000', '\u001b', '\uFFFE', '\uD800']) {
    const { status, stderr } = chart({ ...good, title: `a${bad}b` })
    assert.equal(status, 1)
    assert.match(stderr, /title: expected only characters that XML allows, received U\+/)
  }
})

test('words the output check looks for are fine when the spec says them', () => {
  const { status, stderr } = chart({ ...good, title: 'Infinity and NaN', data: [{ label: 'undefined', value: 1 }] })
  assert.equal(status, 0, stderr)
})
