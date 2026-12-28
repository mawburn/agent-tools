// Runs the workflow script with a stand-in for each function that Claude Code gives it. No agent is started.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

type Call = { prompt: string; options: Record<string, unknown> }
type Answer = (label: string) => unknown
type Result = { results: { name: string; status: string }[]; checked?: unknown; report: unknown }
type Script = (...values: unknown[]) => Promise<Result>

const root = join(import.meta.dirname, '..')
const source = readFileSync(join(root, 'plugin/workflows/unattended.js'), 'utf8')
const AsyncFunction = (async () => {}).constructor as new (...code: string[]) => Script
const script = new AsyncFunction('args', 'agent', 'parallel', 'phase', 'log', source.replace('export const meta', 'const meta'))

const tester = (name: string, model: string) => ({ name, persona: `/p/${name}.md`, job: `The job of ${name}.`, depth: 'skim', actions: 20, model, effort: 'low' })
const args = {
  run: '/run',
  references: '/references',
  product: 'open the page',
  testers: [tester('dana', 'haiku'), tester('kit', 'sonnet')],
  checker: { model: 'opus', effort: 'high' },
}
const done = { status: 'DONE', actions: 9, bugs: 2, score: 6, worst: 'w', best: 'b' }

async function run(answer: Answer, input: unknown = args) {
  const calls: Call[] = []
  const lines: string[] = []
  const agent = async (prompt: string, options: Record<string, unknown>) => {
    calls.push({ prompt, options })
    return answer(options.label as string)
  }
  const parallel = (tasks: (() => Promise<unknown>)[]) => Promise.all(tasks.map((task) => task().catch(() => null)))
  const result = await script(input, agent, parallel, () => {}, (line: string) => lines.push(line))
  return { calls, lines, result, call: (label: string) => calls.find(({ options }) => options.label === label) }
}

test('each tester gets only their own job, model and folder', async () => {
  const { call } = await run(() => done)
  const dana = call('dana')
  assert.equal(dana?.options.model, 'haiku')
  assert.equal(dana?.options.effort, 'low')
  assert.equal(dana?.options.agentType, 'test-personas:tester')
  assert.match(dana?.prompt ?? '', /The job of dana\..*Stop after 20 actions/s)
  assert.doesNotMatch(dana?.prompt ?? '', /kit|PLAN\.md/)
})

test('the checker and the report come after the testers', async () => {
  const { calls, call, result } = await run((label) => (['dana', 'kit'].includes(label) ? done : 'text'))
  assert.deepEqual(calls.map(({ options }) => options.label), ['dana', 'kit', 'bug-checker', 'report'])
  assert.equal(call('bug-checker')?.options.model, 'opus')
  assert.match(call('bug-checker')?.prompt ?? '', /open the page/)
  assert.match(call('report')?.prompt ?? '', /`\/p\/dana\.md`, `\/p\/kit\.md`/)
  assert.deepEqual([result.checked, result.report], ['text', 'text'])
})

test('a tester who fails is named, not left out', async () => {
  const { call, lines, result } = await run((label) => (label === 'kit' ? null : done))
  assert.deepEqual(result.results[1], { name: 'kit', status: 'FAILED' })
  assert.ok(lines.includes('kit did not finish'))
  assert.match(call('report')?.prompt ?? '', /"kit","status":"FAILED"/)
})

test('it stops early when nobody could do the job', async () => {
  const { calls, result } = await run((label) => (label === 'kit' ? null : { ...done, status: 'STUCK' }))
  assert.equal(calls.length, 2)
  assert.equal(result.report, null)
})

test('one stuck tester does not stop the check', async () => {
  const { calls } = await run((label) => (label === 'kit' ? { ...done, status: 'STUCK' } : done))
  assert.equal(calls.length, 4)
})

test('the report says when bugs were not checked', async () => {
  const { call } = await run((label) => (label === 'bug-checker' ? null : done))
  assert.match(call('report')?.prompt ?? '', /no bug was checked/)
})

test('missing input fails with a clear message', async () => {
  for (const input of [null, { ...args, testers: [] }, { ...args, run: '' }]) await assert.rejects(run(() => done, input), /Start this from the test-personas skill/)
})

test('it uses nothing that Claude Code refuses in a workflow', () => {
  assert.doesNotMatch(source, /Date\.now|Math\.random|new Date\(\)|\bimport\b|\brequire\b/)
})
