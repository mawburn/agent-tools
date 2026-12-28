// The example personas are what new ones are modeled on, so they follow the template and stay free of any product.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const skills = join(import.meta.dirname, '../plugin/skills')
const folder = join(skills, 'test-personas/personas')
const template = readFileSync(join(skills, 'new-persona/template.md'), 'utf8')
const parts = (text: string) => [...text.matchAll(/^- \*\*(.+?):\*\* (.+)$/gm)].map(([, name, value]) => ({ name, value }))

const depths = [...template.matchAll(/^\| `(\w+)` \|/gm)].map(([, depth]) => depth)
const required = parts(template.split('Add these lines only when they matter')[0]).map(({ name }) => name)
const personas = readdirSync(folder).map((file) => ({ file, text: readFileSync(join(folder, file), 'utf8') }))

test('the template names the parts and the depths', () => {
  assert.deepEqual(required, ['Background', 'Attitude', 'Habits', 'Watches for', 'Blind spot', 'Depth'])
  assert.deepEqual(depths, ['skim', 'standard', 'deep'])
})

for (const { file, text } of personas) {
  test(`${file} follows the template`, () => {
    assert.match(text, /^# \p{Lu}[\p{L} -]+, \d{2}, \w+\/\w+\n/u)
    assert.equal(file, `${text.match(/^# (\S+)/)?.[1].toLowerCase()}.md`)
    assert.deepEqual(parts(text).map(({ name }) => name), required)
    assert.ok(depths.includes(parts(text).at(-1)?.value ?? ''), 'has a known depth')
  })

  test(`${file} is not tied to a kind of product`, () => {
    assert.doesNotMatch(text, /\b(games?|gamers?|players?|shops?|websites?|apps?|checkout)\b/i)
  })
}

test('the examples cover every depth', () => {
  assert.deepEqual(new Set(personas.map(({ text }) => parts(text).at(-1)?.value)), new Set(depths))
})
