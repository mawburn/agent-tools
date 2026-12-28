// Agents find a skill only at skills/<name>/SKILL.md, and some load nothing without an error when it is elsewhere.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import test from 'node:test'

const root = join(import.meta.dirname, '..')
const json = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf8'))
const slashes = (path: string) => path.replaceAll('\\', '/')
const find = (glob: string) => globSync(glob, { cwd: root, exclude: ['node_modules/**'] }).map(slashes).sort()
const { plugins }: { plugins: { name: string; source: string }[] } = json('.claude-plugin/marketplace.json')
// A plugin has a skill with its own name, and may have more.
const skills = plugins.flatMap(({ source }) => find(slashes(join(source, 'skills/*/SKILL.md'))))

for (const { name, source } of plugins) {
  test(`${name} can be installed`, () => {
    assert.equal(json(`${source}/.claude-plugin/plugin.json`).name, name)
    assert.ok(skills.includes(slashes(join(source, `skills/${name}/SKILL.md`))))
  })
}

for (const path of skills) {
  test(`${path} has the name of its folder`, () => {
    assert.match(readFileSync(join(root, path), 'utf8'), new RegExp(`^name: ${basename(dirname(path))}$`, 'm'))
  })
}

test('no skill is where agents would miss it', () => {
  assert.deepEqual(find('plugins/**/SKILL.md'), skills.toSorted())
})

test('Pi finds the same skills as the marketplace', () => {
  const { pi }: { pi: { skills: string[] } } = json('package.json')
  assert.deepEqual(pi.skills.flatMap((glob) => find(`${glob}/*/SKILL.md`)).sort(), skills.toSorted())
})
