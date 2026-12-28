// The instructions are the product, so what they point to must exist and what they repeat must agree.
import assert from 'node:assert/strict'
import { existsSync, globSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import test from 'node:test'

const root = join(import.meta.dirname, '..')
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const skill = read('plugin/skills/test-personas/SKILL.md')
const settings = read('plugin/skills/test-personas/references/settings.md')
const firstJson = (text: string) => JSON.parse(text.match(/```json\n([\s\S]+?)```/)?.[1] ?? '')

for (const name of ['test-personas', 'new-persona']) {
  const folder = join(root, 'plugin/skills', name)

  test(`${name} works when its folder is copied alone`, () => {
    for (const file of globSync('**/*.md', { cwd: folder })) {
      for (const [, link] of readFileSync(join(folder, file), 'utf8').matchAll(/\]\((?!http|<)([^)#]+)\)/g)) {
        // Links inside the report template point to files of a run.
        if (file.endsWith('report.md')) continue
        const target = join(folder, dirname(file), link)
        assert.ok(existsSync(target), `${file} links to ${link}`)
        assert.doesNotMatch(relative(folder, target), /^\.\./, `${file} links out of the skill`)
      }
    }
  })

  test(`${name} hints that plain English works`, () => {
    assert.match(readFileSync(join(folder, 'SKILL.md'), 'utf8'), /^argument-hint: '\[.*plain English.*leave empty.*\]'$/m)
  })
}

test('the README shows the default settings', () => {
  assert.deepEqual(firstJson(read('README.md')), firstJson(settings))
})

test('every setting is explained', () => {
  for (const key of Object.keys(firstJson(settings))) assert.match(settings, new RegExp(`^\\|.*\`${key}\`.*\\|.*\\|$`, 'm'), key)
})

test('every depth has an action limit and a meaning for testers', () => {
  for (const depth of Object.keys(firstJson(settings).actions)) {
    assert.ok(read('plugin/skills/test-personas/references/brief.md').includes(`- **${depth}:**`), depth)
    assert.ok(read('plugin/skills/new-persona/template.md').includes(`| \`${depth}\` |`), depth)
  }
})

test('the skill names agents and a workflow that the plugin has', () => {
  const names = [...skill.matchAll(/`test-personas:([\w-]+)`/g)].map(([, name]) => name)
  assert.deepEqual([...new Set(names)].sort(), ['bug-checker', 'tester', 'unattended'])
  for (const name of ['tester', 'bug-checker']) assert.match(read(`plugin/agents/${name}.md`), new RegExp(`^name: ${name}$`, 'm'))
})

test('testers are not shown the project\'s instructions', () => {
  assert.match(read('plugin/agents/tester.md'), /^omitClaudeMd: true$/m)
})
