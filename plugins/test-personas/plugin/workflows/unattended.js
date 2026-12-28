export const meta = {
  name: 'unattended',
  description: 'Run a persona test start to finish: testers, bug check, report. The test-personas skill prepares it',
  whenToUse: 'Only from the test-personas skill, when askLater is off. It needs a run folder with BRIEF.md and PLAN.md',
  phases: [
    { title: 'Test', detail: 'one agent for each persona, all at once' },
    { title: 'Check', detail: 'one agent replays every bug' },
    { title: 'Report', detail: 'one agent drafts the report' },
  ],
}

const { run, references, product, testers, checker = {} } = args ?? {}
if (!run || !references || !product || !testers?.length) {
  throw new Error('args needs run, references, product and testers. Start this from the test-personas skill, which prepares them')
}

const STOP = {
  type: 'object',
  properties: {
    status: { enum: ['DONE', 'LIMIT', 'STUCK'] },
    actions: { type: 'integer' },
    bugs: { type: 'integer', description: 'how many bug notes you wrote' },
    score: { type: 'integer', minimum: 1, maximum: 10 },
    worst: { type: 'string' },
    best: { type: 'string' },
  },
  required: ['status', 'actions', 'bugs', 'score', 'worst', 'best'],
}

phase('Test')
// All testers must finish first: the checker merges bugs that several of them met.
const stops = await parallel(testers.map((tester) => () => agent(
  `You are the tester in \`${tester.persona}\`. Read it, then \`${run}/BRIEF.md\`. Your folder is \`${run}/testers/${tester.name}/\`. ` +
  `Your job: ${tester.job} Depth: ${tester.depth}. Stop after ${tester.actions} actions.\n\n` +
  `When you have written your last note, and not before, open \`${run}/QUESTIONS.md\`. ` +
  'Answer each question as yourself, from what you saw, and write the questions and answers to `interview.md` in your folder. Say so if you are not sure.',
  { label: tester.name, phase: 'Test', agentType: 'test-personas:tester', model: tester.model, effort: tester.effort, schema: STOP },
)))

const results = testers.map(({ name }, i) => ({ name, ...(stops[i] ?? { status: 'FAILED' }) }))
for (const { name, status, actions, bugs } of results) log(status === 'FAILED' ? `${name} did not finish` : `${name}: ${status}, ${actions} actions, ${bugs} bugs`)
if (results.every(({ status }) => status === 'FAILED' || status === 'STUCK')) {
  log('No tester could do the job, so there is nothing to check yet')
  return { results, report: null }
}

phase('Check')
const checked = await agent(
  `Run folder: \`${run}\`. \`BUGS.md\` looks as \`${references}/report.md\` says. How to open the product: ${product}`,
  { label: 'bug-checker', agentType: 'test-personas:bug-checker', ...checker },
)
if (!checked) log('The bugs were not checked')

phase('Report')
// Claude Code does not let subagents write report files, so the main session saves this one.
const report = await agent(
  `Draft \`REPORT.md\` as \`${references}/report.md\` says. Take it from \`PLAN.md\`, \`BUGS.md\`, and each tester's \`notes.md\` and \`interview.md\` in \`${run}\`, and from their personas: ${testers.map(({ persona }) => `\`${persona}\``).join(', ')}. ` +
  `Do not use the product and do not add findings of your own. How the testers ended: ${JSON.stringify(results)}. ` +
  (checked ? '' : 'The bug check failed, so say that no bug was checked. ') +
  'Leave the cost line as "Cost: not filled in yet". Do not write a file. Reply with the full text of the report and nothing else.',
  { label: 'report', ...checker },
)

return { results, checked, report }
