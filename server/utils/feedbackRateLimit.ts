import {
  FEEDBACK_GLOBAL_LIMIT,
  FEEDBACK_RATE_WINDOW_MS,
  FEEDBACK_VISITOR_LIMIT,
} from '../../shared/feedback/limits.ts'
import type { FeedbackD1Database, FeedbackEnv } from './feedbackEnv.ts'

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

const PRUNE = `
DELETE FROM feedback_rate_limits
WHERE window_start < ?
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

export function rateLimitHmacMaterial(env: FeedbackEnv): string {
  return [
    'chinesenamegenerator-feedback-rate-v1',
    env.NOTION_TOKEN?.trim() || '',
    env.NOTION_FEEDBACK_DATA_SOURCE_ID?.trim() || '',
    env.FEEDBACK_EMAIL_TO?.trim() || '',
  ].join('|')
}

export async function hmacRateLimitKey(value: string, secretMaterial: string): Promise<string> {
  const encoder = new TextEncoder()
  const keyBytes = await crypto.subtle.digest('SHA-256', encoder.encode(secretMaterial))
  const key = await crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value))
  return [...new Uint8Array(signature)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function clientIpFromHeaders(headers: {
  cfConnectingIp?: string
  hostname: string
}): string {
  const cfIp = headers.cfConnectingIp?.trim()
  if (cfIp) return cfIp
  if (headers.hostname === 'localhost' || headers.hostname === '127.0.0.1') return 'local'
  return 'unknown'
}

async function ensureTable(db: FeedbackD1Database): Promise<void> {
  if (tableReady) return
  await db.prepare(CREATE_TABLE).run()
  tableReady = true
}

async function pruneD1(db: FeedbackD1Database, windowStart: number): Promise<void> {
  await ensureTable(db)
  await db.prepare(PRUNE).bind(windowStart).run()
}

function pruneMemory(windowStart: number): void {
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.windowStart < windowStart) memoryBuckets.delete(key)
  }
}

async function readCountD1(
  db: FeedbackD1Database,
  bucketKey: string,
  windowStart: number,
): Promise<number> {
  const row = await db.prepare(SELECT).bind(bucketKey).first<{ window_start: number, hit_count: number }>()
  if (!row || Number(row.window_start) !== windowStart) return 0
  return Number(row.hit_count) || 0
}

async function bumpD1(
  db: FeedbackD1Database,
  bucketKey: string,
  windowStart: number,
): Promise<number> {
  await ensureTable(db)
  await db.prepare(UPSERT).bind(bucketKey, windowStart).run()
  return await readCountD1(db, bucketKey, windowStart) || 1
}

function readCountMemory(bucketKey: string, windowStart: number): number {
  const current = memoryBuckets.get(bucketKey)
  if (!current || current.windowStart !== windowStart) return 0
  return current.hitCount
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
  const retryAfterSec = Math.max(1, Math.ceil((windowStart + FEEDBACK_RATE_WINDOW_MS - now) / 1000))

  if (options.db) await pruneD1(options.db, windowStart)
  else pruneMemory(windowStart)

  const visitorCount = options.db
    ? await bumpD1(options.db, visitorBucket, windowStart)
    : bumpMemory(visitorBucket, windowStart)

  if (visitorCount > FEEDBACK_VISITOR_LIMIT) {
    return { allowed: false, retryAfterSec }
  }

  const globalCount = options.db
    ? await bumpD1(options.db, globalBucket, windowStart)
    : bumpMemory(globalBucket, windowStart)

  if (globalCount > FEEDBACK_GLOBAL_LIMIT) {
    return { allowed: false, retryAfterSec }
  }
  return { allowed: true, retryAfterSec }
}

export async function peekFeedbackRateLimitCount(options: {
  db?: FeedbackD1Database
  bucket: 'global' | string
  now?: number
}): Promise<number> {
  const windowStart = currentWindowStart(options.now ?? Date.now())
  const key = options.bucket === 'global' ? 'g:all' : `v:${options.bucket}`
  if (options.db) return await readCountD1(options.db, key, windowStart)
  return readCountMemory(key, windowStart)
}
