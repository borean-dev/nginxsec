#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { audit, severities } from './engine/index.ts'
import { serveMcp } from './mcp.ts'
import { fails, format, formats } from './engine/formats.ts'

const [command, ...args] = process.argv.slice(2)
if (command === 'mcp') await serveMcp()
else if (command === 'check') {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        format: { type: 'string', default: 'text' },
        'fail-on': { type: 'string', default: 'high' },
      },
    })
    const file = positionals[0],
      threshold = values['fail-on']!
    if (!file || positionals.length !== 1) throw new Error('Supply one config file or - for stdin')
    if (![...severities, 'none'].includes(threshold)) throw new Error('Invalid --fail-on threshold')
    const report = audit(readFileSync(file === '-' ? 0 : file, 'utf8'), file === '-' ? 'nginx.conf' : file)
    console.log(format(report, values.format!))
    if (fails(report, threshold as (typeof severities)[number] | 'none')) process.exitCode = 1
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Check failed')
    process.exitCode = 2
  }
} else {
  console.log(
    `nginxsec check nginx.conf --format ${formats.join('|')} --fail-on ${[...severities, 'none'].join('|')}\nnginxsec mcp`,
  )
  if (command && command !== '--help') process.exitCode = 2
}
