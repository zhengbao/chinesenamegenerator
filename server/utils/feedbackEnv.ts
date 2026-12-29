export interface FeedbackEmailBinding {
  send: (message: {
    to: string
    from: string | { email: string, name: string }
    subject: string
    html?: string
    text?: string
    replyTo?: string
    attachments?: Array<{
      content: ArrayBuffer | Uint8Array | string
      filename: string
      type: string
      disposition: 'attachment' | 'inline'
    }>
  }) => Promise<{ messageId: string }>
}

export interface FeedbackD1Statement {
  bind: (...values: unknown[]) => FeedbackD1Statement
  first: <T = Record<string, unknown>>() => Promise<T | null>
  run: () => Promise<unknown>
}

export interface FeedbackD1Database {
  prepare: (query: string) => FeedbackD1Statement
}

export interface FeedbackEnv {
  STATS_DB?: FeedbackD1Database
  FEEDBACK_EMAIL?: FeedbackEmailBinding
  NOTION_TOKEN?: string
  NOTION_FEEDBACK_DATA_SOURCE_ID?: string
  FEEDBACK_EMAIL_TO?: string
}

interface FeedbackEventContext {
  cloudflare?: { env?: FeedbackEnv }
  _platform?: { cloudflare?: { env?: FeedbackEnv } }
}

export function getFeedbackEnv(event: { context: FeedbackEventContext }): FeedbackEnv {
  return event.context.cloudflare?.env
    ?? event.context._platform?.cloudflare?.env
    ?? (globalThis as { __env__?: FeedbackEnv }).__env__
    ?? {}
}

export function notionConfigured(env: FeedbackEnv): boolean {
  return Boolean(env.NOTION_TOKEN?.trim() && env.NOTION_FEEDBACK_DATA_SOURCE_ID?.trim())
}

export function emailConfigured(env: FeedbackEnv): boolean {
  return Boolean(env.FEEDBACK_EMAIL && env.FEEDBACK_EMAIL_TO?.trim())
}
