// A research agent with one tool, read_page. Usage: npx tsx agent.ts "your question"
import { AgentBuilder, streamAgentTurnInProcess } from 'loopzero-agents'
import { runHeadlessTurn } from 'loopzero-agents/commands'
import { z } from 'zod'

import { readPageTool } from './read-page.js'

const agent = AgentBuilder.create()
  .input(z.object({ message: z.string() }))
  .model('openrouter/openrouter/free')
  .system('Answer from the pages you read with read_page. Name the URL behind each claim.')
  .tool(readPageTool)
  .build()

const chunks = streamAgentTurnInProcess({ default: agent }, process.env.OPENROUTER_API_KEY ?? '', {
  message: process.argv[2] ?? '',
})

const result = await runHeadlessTurn(chunks, {
  io: { out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s) },
  onFormatError: 'fail',
  format: (event) => {
    if (event.type === 'text') return { out: event.text }
    if (event.type === 'tool-call') return { err: `> ${event.name} ${JSON.stringify(event.input)}\n` }
    if (event.type === 'tool-result') {
      if (event.isError || typeof event.result !== 'string') return { err: `  failed: ${JSON.stringify(event.result)}\n` }
      const r = JSON.parse(event.result)
      const page = r.final_url ?? r.url // web_fetch and Firecrawl name the page differently
      return { err: `  ${page} via ${r.via}, ${r.ok ? `${r.content.length} chars` : r.error}\n` }
    }
    return undefined
  },
})
if (result.outcome === 'error') process.stderr.write(`error: ${result.errorMessage ?? 'agent turn failed'}\n`)
if (result.outcome === 'cut') process.stderr.write(`turn stopped: ${result.stopReason ?? 'unknown reason'}\n`)
if (result.outcome === 'empty') process.stderr.write('the turn produced no text and no tool calls\n')
process.exitCode = result.exitCode
