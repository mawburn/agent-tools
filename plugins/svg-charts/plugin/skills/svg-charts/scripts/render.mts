#!/usr/bin/env node
// Turns a JSON spec into an SVG chart, or says why it cannot. Nothing is written unless the whole chart is good.
import { readFileSync, statSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import * as charts from './charts/index.mts'
import { render } from './lib/card.mts'

const HELP = `Usage: node render.mts <spec.json> -o <chart.svg>

Spec keys:
  type      required: ${Object.keys(charts).join(', ')}
  title     required: the takeaway, not the topic
  source    required: command, date range or "sample data"
  data      required: its shape depends on type; SKILL.md, one folder up, has one line per type
  kicker, subtitle, callout, unit   optional

Exit codes: 0 written, 1 invalid spec or text that cannot fit, 2 wrong usage or a file problem.`

// Windows PowerShell 5.1 writes UTF-16LE; both decoders drop the byte-order mark.
function decode(bytes: Uint8Array) {
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : 'utf-8'
  return new TextDecoder(encoding, { fatal: true }).decode(bytes)
}

const OPTIONS = { output: { type: 'string', short: 'o' }, help: { type: 'boolean', short: 'h' } } as const
const parse = (args: string[]) => parseArgs({ args, allowPositionals: true, options: OPTIONS })

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error))

// The same for two names of one file: relative, different case or a link.
function identity(path: string) {
  const stats = statSync(path, { bigint: true, throwIfNoEntry: false })
  return stats && `${stats.dev}:${stats.ino}`
}

// Says so when a failed run named an output, so that an old file there is not taken for a new one.
function refuse(output: string | boolean | undefined, code: number, ...messages: string[]) {
  if (typeof output === 'string') messages.push(`${output} not written`)
  console.error(messages.join('\n'))
  return code
}

function main(args: string[]) {
  let parsed: ReturnType<typeof parse>
  try {
    parsed = parse(args)
  } catch (error) {
    // The strict parse gave up, so a lenient one finds the output.
    const { output } = parseArgs({ args, options: OPTIONS, strict: false }).values
    return refuse(output, 2, `${reason(error)}\n\n${HELP}`)
  }
  const { values, positionals } = parsed
  if (values.help) {
    console.log(HELP)
    return 0
  }
  const [input] = positionals
  const { output } = values
  if (!output) return refuse(output, 2, HELP)
  if (positionals.length !== 1) {
    return refuse(output, 2, `expected one spec file, received ${positionals.length}: ${positionals.join(' ')}\n\n${HELP}`)
  }

  let bytes
  try {
    bytes = readFileSync(input)
  } catch (error) {
    return refuse(output, 2, `cannot read ${input}: ${reason(error)}`)
  }
  let spec: unknown
  try {
    spec = JSON.parse(decode(bytes))
  } catch (error) {
    return refuse(output, 1, `${input}: not valid JSON in UTF-8 or UTF-16LE: ${reason(error)}`)
  }
  const { svg, errors } = render(spec, charts)
  if (errors) return refuse(output, 1, ...errors)
  try {
    if (identity(output) === identity(input)) return refuse(output, 2, `${output} is the spec file; choose another output path`)
    writeFileSync(output, svg)
  } catch (error) {
    return refuse(output, 2, `cannot write ${output}: ${reason(error)}`)
  }
  return 0
}

// Not process.exit, which can cut off a long error list on a pipe.
process.exitCode = main(process.argv.slice(2))
