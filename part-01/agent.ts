// A terminal coding agent in one file, built on loopzero-agents.
// Usage: npx tsx agent.ts "fix the failing test"   (run it from the project you want changed)
import { createInterface } from 'node:readline'
import { AgentBuilder, resolveTrustPosture, streamAgentTurnInProcess } from 'loopzero-agents'
import { readHeadlessPrompt, runHeadlessTurn } from 'loopzero-agents/commands'
import { codingAgentPreset } from 'loopzero-agents/presets'
import { z } from 'zod'

const cwd = process.cwd()

const agent = AgentBuilder.create()
  .input(z.object({ message: z.string() }))
  .model('openrouter/openrouter/free')
  .maxIterations(25) // the SDK default is 8 tool-calling steps per turn
  .system(
    `You are a coding agent working in ${cwd}. Read the code before you change it, ` +
      'make the smallest change that solves the task, run the tests to check your work, ' +
      'and finish with a short summary of what you changed.',
  )
  // Read, Glob, Grep, Edit, ApplyPatch, Bash and friends, confined to cwd by the sandbox.
  // Edit, ApplyPatch and Bash come with an approval gate already declared.
  .capability(
    codingAgentPreset({
      cwd,
      sandboxMode: 'workspace-write',
      // Do not load MCP servers, skills or hooks from the repository itself.
      posture: resolveTrustPosture({ capabilities: ['projectSettings'], isTrusted: () => false }),
    }),
  )
  .build()

// Answers come from stdin, one line per approval, whether it is a terminal or a pipe.
const lines = createInterface({ input: process.stdin })[Symbol.asyncIterator]()

async function ask(question: string): Promise<boolean> {
  process.stderr.write(`${question} [y/N] `)
  const answer = await lines.next()
  return !answer.done && answer.value.trim().toLowerCase().startsWith('y')
}

const prompt = readHeadlessPrompt({ prompt: process.argv[2], stdin: 'ignore', readStdin: () => '' })
const apiKey = process.env.OPENROUTER_API_KEY ?? ''

const chunks = streamAgentTurnInProcess({ default: agent }, apiKey, {
  message: prompt,
  awaitApproval: ({ toolName, opts }) => ask(`\n${opts.question ?? `Run ${toolName}?`}`),
})

const result = await runHeadlessTurn(chunks, {
  io: { out: (s) => process.stdout.write(s), err: (s) => process.stderr.write(s) },
  // Show each tool call with its input, so an approval question is answered knowing what it runs.
  format: (event) => {
    switch (event.type) {
      case 'text':
        return { out: event.text }
      case 'tool-call':
        return { err: `\n> ${event.name} ${JSON.stringify(event.input).slice(0, 400)}\n` }
      case 'tool-result':
        if (event.refusal) return { err: `  refused (${event.refusal.by})\n` }
        if (event.isError) return { err: `  failed: ${JSON.stringify(event.result).slice(0, 200)}\n` }
        return undefined
      case 'error':
        return { err: `error: ${event.message}\n` }
      default:
        return undefined
    }
  },
})
process.exit(result.exitCode)
