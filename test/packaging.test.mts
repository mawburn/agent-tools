// Agents find a skill only at skills/<name>/SKILL.md, and some load nothing without an error when it is elsewhere.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const root = join(import.meta.dirname, '..')
const json = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const slashes = (path: string) => path.replaceAll('\\', '/')
const { plugins }: { plugins: { name: string; source: string }[] } = json('.claude-plugin/marketplace.json')

for (const { name, source } of plugins) {
  test(`${name} can be installed`, () => {
    assert.equal(json(`${source}/.claude-plugin/plugin.json`).name, name)
    assert.match(readFileSync(join(root, source, `skills/${name}/SKILL.md`), 'utf8'), new RegExp(`^name: ${name}$`, 'm'))
  })
}

test('Pi finds the same skills as the marketplace', () => {
  const { pi }: { pi: { skills: string[] } } = json('package.json')
  const found = pi.skills.flatMap(glob => globSync(`${glob}/*/SKILL.md`, { cwd: root })).map(slashes)
  assert.deepEqual(found.sort(), plugins.map(p => slashes(join(p.source, `skills/${p.name}/SKILL.md`))).sort())
})
