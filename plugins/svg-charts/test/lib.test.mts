// Number formatting, text fitting, the output check and the palette.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { check } from '../plugin/skills/svg-charts/scripts/lib/card.mts'
import { number } from '../plugin/skills/svg-charts/scripts/lib/format.mts'
import { shorten, width, wrap, type Box } from '../plugin/skills/svg-charts/scripts/lib/text.mts'
import { COLORS } from '../plugin/skills/svg-charts/scripts/lib/theme.mts'

test('numbers have thousands separators, at most 3 decimals and are never a false zero', () => {
  const cases: [number, string][] = [
    [0, '0'],
    [-0, '0'],
    [1234567.5, '1,234,567.5'],
    [2.00049, '2'],
    [0.12345, '0.123'],
    [0.0004, '<0.001'],
    [-0.0004, '>−0.001'],
    [-1500, '−1,500'],
    [1e21, '1,000,000,000,000,000,000,000'],
  ]
  for (const [value, shown] of cases) assert.equal(number(value), shown)
  assert.equal(number(890, 'ms'), '890 ms')
  assert.equal(number(12, '%'), '12%')
  for (const value of [NaN, Infinity, undefined, '3']) assert.throws(() => number(value as number))
})

test('wider kinds of character are estimated wider', () => {
  const at = (s: string) => width(s, 'li') / (12.5 * 1.05)
  assert.equal(at('a').toFixed(3), '0.586')
  assert.equal(at('中').toFixed(3), '1.000')
  assert.equal(at('🔥').toFixed(3), '1.400')
  assert.equal(at('👨‍👩‍👧‍👦').toFixed(3), '1.400')
  assert.equal(at('ஔ').toFixed(3), '0.900')
  // Keycaps, with and without the variation selector.
  for (const keycap of ['1\uFE0F\u20E3', '#\u20E3']) assert.equal(at(keycap).toFixed(3), '1.400')
  // A joined sequence that is no standard emoji is counted as its parts.
  assert.equal(at('🐱\u200D🚀').toFixed(3), '2.800')
  // Pictographs without the variation selector are still emoji; © has a measured width.
  assert.equal(at('❤').toFixed(3), '1.400')
  assert.equal(at('©').toFixed(3), '0.586')
  // Greek and Cyrillic are measured: some letters are far wider than the figure for unknown characters.
  for (const letter of 'ЩЮЖШМФΩΨ') assert.ok(width(letter, 'title') > width('n', 'title'), letter)
  assert.ok(width('Щ', 'title') / (23 * 1.05) > 1)
  // A combining accent adds nothing.
  assert.equal(at('e\u0301'), at('e'))
})

test('shortened text fits its space', () => {
  for (const s of ['a long sentence that goes on and on', 'src/deep/down/in/the/tree/file.test.ts', `dir/${'x'.repeat(80)}.ts`, '中'.repeat(40)]) {
    const short = shorten(s, 'li', 120)
    assert.ok(width(short, 'li') <= 120, short)
    assert.ok(short.includes('…'), short)
  }
  assert.equal(shorten('short', 'li', 120), 'short')
  assert.match(shorten('src/deep/down/in/the/tree/file.ts', 'li', 120), /^src\/.*…\/file\.ts$/)
  assert.match(shorten(`dir/${'x'.repeat(80)}.ts`, 'li', 120), /x\.ts$/)
  assert.match(shorten('a long sentence that goes on and on', 'li', 120), /^a long .*…$/)
})

test('a path with spaces keeps its filename', () => {
  const cases: [string, RegExp][] = [
    ['C:\\Users\\someone\\My Projects\\A Long Folder Name\\quarterly report final.xlsx', /^C:\\U.*…\\quarterly report final\.xlsx$/],
    ['C:/Program Files/Some Vendor Name/Another Folder/bin/Makefile', /^C:\/Program.*…\/Makefile$/],
    ['./My Folder/Another Long Folder Name/And One More/Makefile', /^\.\/My.*…\/Makefile$/],
    ['~/Library/Application Support/Some Vendor/preferences file', /^~\/.*…\/preferences file$/],
    ['\\\\server\\shared documents\\finance department\\year end summary', /^\\\\server.*…\\year end summary$/],
  ]
  for (const [path, shown] of cases) {
    const short = shorten(path, 'li', 260)
    assert.match(short, shown)
    assert.ok(width(short, 'li') <= 260, short)
  }
})

test('prose that holds a path shortens the path, not its own end', () => {
  const short = shorten('src/components/dashboard/widgets/RevenueBreakdownChart.tsx edits', 'li', 260)
  assert.match(short, /…\/RevenueBreakdownChart\.tsx edits$/)
  assert.ok(width(short, 'li') <= 260, short)
  // Words that only happen to hold a slash are not paths.
  assert.match(shorten('requests and/or retries that waited on the database pool', 'li', 260), /^requests and\/or .*…$/)
})

test('wrapping keeps every character and gives up past the line limit', () => {
  for (const s of ['one two three four five six seven eight nine', '中文没有空格所以在任何地方都可以换行'.repeat(2), 'x'.repeat(90)]) {
    const lines = wrap(s, 'sub', 150, 20)!
    assert.ok(lines.length > 1)
    assert.equal(lines.join('').replaceAll(' ', ''), s.replaceAll(' ', ''))
    for (const line of lines) assert.ok(width(line, 'sub') <= 150, line)
    assert.equal(wrap(s, 'sub', 150, lines.length - 1), null)
  }
})

test('wrapping never parts a mark from its letter', () => {
  // Decomposed Japanese: each kana is followed by a combining voicing mark.
  const s = 'か\u3099'.repeat(45)
  const lines = wrap(s, 'title', 500, 5)!
  assert.equal(lines.join(''), s)
  for (const line of lines) {
    assert.ok(!line.startsWith('\u3099'), line)
    assert.ok(width(line, 'title') <= 500, line)
  }
})

test('the output check names text that collides or leaves the card, and bad numbers', () => {
  const box = (name: string, x0: number, y0: number, extra?: Partial<Box>): Box => ({ name, value: name, x0, x1: x0 + 50, y0, y1: y0 + 10, max: 60, ...extra })
  const clean = '<svg><text x="1">fine</text></svg>'
  assert.deepEqual(check(clean, [box('title', 10, 10), box('source', 10, 40)], 100, {}), [])
  assert.match(check(clean, [box('title', 10, 10), box('subtitle', 30, 15)], 100, {})[0], /title .*overlaps subtitle/)
  assert.match(check(clean, [box('source', 700, 10)], 100, {})[0], /source .*leaves the card/)
  assert.match(check(clean, [box('value', -1, 10)], 100, {})[0], /value .*leaves the card/)
  assert.match(check(clean, [box('kicker', 10, -1)], 100, {})[0], /kicker .*leaves the card/)
  assert.match(check(clean, [box('source', 10, 95)], 100, {})[0], /leaves the card/)
  assert.match(check(clean, [box('kicker', 10, 10, { max: 20 })], 100, {})[0], /kicker .*wider than its space/)
  for (const bad of ['<rect x="NaN"/>', '<rect y="undefined"/>', '<style>a{width:Infinitypx}</style>', '<text>NaN ms</text>']) {
    assert.equal(check(bad, [], 100, { title: 'T' }).length, 1, bad)
  }
  for (const bad of ['<rect width="-3"/>', '<rect rx="-1"/>', '<style>a{height:-2px}</style>']) {
    assert.match(check(bad, [], 100, {})[0], /negative size/)
  }
})

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

test('text and marks stand out from the card in both themes', () => {
  for (const [theme, colors] of Object.entries(COLORS)) {
    for (const background of [colors.bg, colors.bg2]) {
      assert.ok(contrast(colors.ink, background) >= 14, `${theme} ink`)
      assert.ok(contrast(colors.ink2, background) >= 6, `${theme} ink2`)
      for (const name of ['mint', 'gold', 'sky', 'purple', 'pale'] as const) {
        assert.ok(contrast(colors[name], background) >= 4, `${theme} ${name} ${contrast(colors[name], background).toFixed(2)}`)
      }
    }
  }
})

test('no style rule can reach another svg on the same page', () => {
  const svg = readFileSync(join(import.meta.dirname, '../examples/bar.svg'), 'utf8')
  const css = svg.match(/<style>([\s\S]*)<\/style>/)![1]
  assert.ok(css.includes('svg:root:has(#z1:target)'))
  assert.doesNotMatch(css, /(^|[{}\n])svg(?!:root)/)
})
