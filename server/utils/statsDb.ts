export const STATS_CATEGORIES = [
  'surname',
  'given_name',
  'full_name',
  'style',
  'element',
  'personality',
  'mode',
  'feature',
  'checkup_verdict',
] as const

export type StatsCategory = (typeof STATS_CATEGORIES)[number]

export interface StatsEventInput {
  category: string
  key: string
  meta?: Record<string, string>
}

export interface ValidatedStatsEvent {
  category: StatsCategory
  key: string
  metaJson: string | null
}

export interface StatsD1Statement {
  bind: (...values: unknown[]) => StatsD1Statement
  all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>
  first: <T = Record<string, unknown>>() => Promise<T | null>
}

export interface StatsD1Database {
  prepare: (query: string) => StatsD1Statement
  batch: (statements: StatsD1Statement[]) => Promise<unknown>
}

const CATEGORY_SET = new Set<string>(STATS_CATEGORIES)
const MAX_EVENTS = 12
const MAX_KEY_CHARS = 32
const MAX_META_BYTES = 256

interface StatsEnv {
  STATS_DB?: StatsD1Database
}

interface StatsEventContext {
  cloudflare?: { env?: StatsEnv }
  _platform?: { cloudflare?: { env?: StatsEnv } }
}

export function getStatsDb(event: { context: StatsEventContext }): StatsD1Database | undefined {
  // Direct Worker requests expose the binding on event.context.cloudflare.env.
  // Nuxt SSR $fetch creates an internal event that may omit that context, so
  // fall back to Nitro's request-scoped Worker env.
  return event.context.cloudflare?.env?.STATS_DB
    ?? event.context._platform?.cloudflare?.env?.STATS_DB
    ?? (globalThis as { __env__?: StatsEnv }).__env__?.STATS_DB
}

export function utcDateStamp(now = new Date()): string {
  return now.toISOString().slice(0, 10)
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function validateMeta(meta: unknown): string | null {
  if (meta === undefined || meta === null) return null
  if (!isPlainObject(meta)) {
    throw createError({ statusCode: 400, statusMessage: 'Event meta must be an object of string values.' })
  }
  const clean: Record<string, string> = {}
  for (const [key, value] of Object.entries(meta)) {
    if (typeof value !== 'string') {
      throw createError({ statusCode: 400, statusMessage: 'Event meta values must be strings.' })
    }
    clean[key] = value
  }
  const json = JSON.stringify(clean)
  if (new TextEncoder().encode(json).length > MAX_META_BYTES) {
    throw createError({ statusCode: 400, statusMessage: 'Event meta exceeds 256 bytes.' })
  }
  return json
}

export function validateTrackPayload(body: unknown): ValidatedStatsEvent[] {
  if (!isPlainObject(body) || !Array.isArray(body.events)) {
    throw createError({ statusCode: 400, statusMessage: 'Expected { events: [...] }.' })
  }
  if (body.events.length > MAX_EVENTS) {
    throw createError({ statusCode: 400, statusMessage: 'At most 12 events per request.' })
  }

  return body.events.map((raw, index) => {
    if (!isPlainObject(raw)) {
      throw createError({ statusCode: 400, statusMessage: `Event ${index} is invalid.` })
    }
    const category = typeof raw.category === 'string' ? raw.category.trim() : ''
    if (!CATEGORY_SET.has(category)) {
      throw createError({ statusCode: 400, statusMessage: `Event ${index} has an unsupported category.` })
    }
    if (typeof raw.key !== 'string') {
      throw createError({ statusCode: 400, statusMessage: `Event ${index} key must be a string.` })
    }
    const key = raw.key.trim()
    if (key.length < 1 || key.length > MAX_KEY_CHARS) {
      throw createError({ statusCode: 400, statusMessage: `Event ${index} key must be 1 to 32 characters.` })
    }
    return {
      category: category as StatsCategory,
      key,
      metaJson: validateMeta(raw.meta),
    }
  })
}

export function parseItemMeta(raw: string | null | undefined): Record<string, string> {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!isPlainObject(parsed)) return {}
    const meta: Record<string, string> = {}
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') meta[key] = value
    }
    return meta
  } catch {
    return {}
  }
}
