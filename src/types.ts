/**
 * Duck-typed host faces. The plugin does not import @deepseek-ai packages so
 * it can ship as an independent npm/git bundle against any dsh that exposes
 * these methods.
 *
 * @module dsh-cache-coach/types
 */

/** Model-visible content block. */
export interface ContentBlock {
  type: 'text'
  text: string
}

/** Raw tool definition accepted by ctx.tools.register. */
export interface ToolDefinition {
  name: string
  description: string
  parameters: { type: 'object'; properties: Record<string, unknown>; required?: string[] }
  output: {
    schema: Record<string, unknown>
    render(args: unknown, value: unknown): ContentBlock[]
  }
  execute(args: unknown, exec: unknown): Promise<unknown>
}

/** One resolved system-prompt section. */
export interface AssembledSection {
  name: string
  text: string
}

/** One resolved runtime context contribution. */
export interface AssembledContext {
  name: string
  text: string
}

/** One model-facing tool schema in an assembly. */
export interface AssembledTool {
  name: string
  description?: string
  parameters?: unknown
}

/** Authoritative system-prompt assembly after the waterfall. */
export interface PromptAssembly {
  sections: AssembledSection[]
  contexts: AssembledContext[]
  tools: AssembledTool[]
  variables?: Record<string, string | undefined>
}

/** Token usage as persisted on assistant/message. Counts are disjoint. */
export interface TokenUsage {
  inputTokens?: number
  outputTokens?: number
  cacheReadTokens?: number
  cacheWriteTokens?: number
  reasoningTokens?: number
}

/** Assemble context as supplied by the agent loop. */
export interface AssembleContext {
  agent?: {
    inject?: (message: {
      content: ContentBlock[]
      source: { kind: 'plugin'; plugin: string }
    }) => unknown
    session?: { id?: unknown }
  }
  scope?: unknown
  signal?: AbortSignal
}

/** Slash-command invocation. */
export interface CommandInvocation {
  agent?: {
    session?: { id?: unknown }
  }
  rawInput: string
}

/** Slash-command result. */
export type CommandResult =
  | { kind: 'success'; text?: string }
  | { kind: 'error'; text: string }

/** Session event envelope. */
export interface SessionEvent {
  type: string
  data?: {
    usage?: TokenUsage
    turn?: number
    step?: number
  }
}

/** Host context the plugin actually uses. */
export interface PluginContext {
  tools: { register(definition: ToolDefinition): () => void }
  commands: {
    register(definition: {
      name: string
      description: string
      input?: { hint: string }
      handler: (invocation: CommandInvocation) => CommandResult | Promise<CommandResult>
    }): () => void
  }
  on(
    event: string,
    listener: (...args: never[]) => unknown,
  ): () => void
  webServer: {
    register(route: {
      kind: 'exact' | 'prefix'
      path: string
      handler: (req: { url?: string; method?: string }, res: {
        writeHead(status: number, headers?: Record<string, string>): void
        end(body?: string): void
      }) => void | Promise<void>
    }): () => void
  }
}
