import {
  FEEDBACK_GLOBAL_LIMIT,
  FEEDBACK_RATE_WINDOW_MS,
  FEEDBACK_VISITOR_LIMIT,
} from '../../shared/feedback/limits.ts'
import type { FeedbackD1Database } from './feedbackEnv.ts'

const CREATE_TABLE = `
CREATE TABLE IF NOT EXISTS feedback_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  hit_count INTEGER NOT NULL
)
`

const UPSERT = `
INSERT INTO feedback_rate_limits (bucket_key, window_start, hit_count)
VALUES (?, ?, 1)
ON CONFLICT(bucket_key) DO UPDATE SET
  hit_count = CASE
    WHEN feedback_rate_limits.window_start = excluded.window_start
    THEN feedback_rate_limits.hit_count + 1
    ELSE 1
  END,
  window_start = excluded.window_start
`

const SELECT = `
SELECT window_start, hit_count
FROM feedback_rate_limits
WHERE bucket_key = ?
`

export interface RateLimitResult {
  allowed: boolean
  retryAfterSec: number
}

interface MemoryBucket {
  windowStart: number
  hitCount: number
}

const memoryBuckets = new Map<string, MemoryBucket>()
let tableReady = false

export function resetFeedbackRateLimitMemory(): void {
  memoryBuckets.clear()
  tableReady = false
}

export function currentWindowStart(now = Date.now()): number {
  return Math.floor(now / FEEDBACK_RATE_WINDOW_MS) * FEEDBACK_RATE_WINDOW_MS
}

export async function hashRateLimitKey(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

async function ensureTable(db: FeedbackD1Database): Promise<void> {
  if (tableReady) return
  await db.prepare(CREATE_TABLE).run()
  tableReady = true
}

async function bumpD1(
  db: FeedbackD1Database,
  bucketKey: string,
  windowStart: number,
): Promise<number> {
  await ensureTable(db)
  await db.prepare(UPSERT).bind(bucketKey, windowStart).run()
  const row = await db.prepare(SELECT).bind(bucketKey).first<{ window_start: number, hit_count: number }>()
  if (!row || Number(row.window_start) !== windowStart) return 1
  return Number(row.hit_count) || 1
}

function bumpMemory(bucketKey: string, windowStart: number): number {
  const current = memoryBuckets.get(bucketKey)
  if (!current || current.windowStart !== windowStart) {
    memoryBuckets.set(bucketKey, { windowStart, hitCount: 1 })
    return 1
  }
  current.hitCount += 1
  return current.hitCount
}

export async function consumeFeedbackRateLimit(options: {
  db?: FeedbackD1Database
  visitorKey: string
  now?: number
}): Promise<RateLimitResult> {
  const now = options.now ?? Date.now()
  const windowStart = currentWindowStart(now)
  const visitorBucket = `v:${options.visitorKey}`
  const globalBucket = 'g:all'

  const bump = options.db
    ? (key: string) => bumpD1(options.db!, key, windowStart)
    : (key: string) => Promise.resolve(bumpMemory(key, windowStart))

  const [visitorCount, globalCount] = await Promise.all([
    bump(visitorBucket),
    bump(globalBucket),
  ])

  const retryAfterSec = Math.max(1, Math.ceil((windowStart + FEEDBACK_RATE_WINDOW_MS - now) / 1000))
  if (visitorCount > FEEDBACK_VISITOR_LIMIT || globalCount > FEEDBACK_GLOBAL_LIMIT) {
    return { allowed: false, retryAfterSec }
  }
  return { allowed: true, retryAfterSec }
}
