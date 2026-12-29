import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FEEDBACK_GLOBAL_LIMIT, FEEDBACK_VISITOR_LIMIT } from '../../shared/feedback/limits.ts'
import type { FeedbackD1Database, FeedbackD1Statement } from './feedbackEnv.ts'
import {
  clientIpFromHeaders,
  consumeFeedbackRateLimit,
  hmacRateLimitKey,
  peekFeedbackRateLimitCount,
  rateLimitHmacMaterial,
  resetFeedbackRateLimitMemory,
} from './feedbackRateLimit.ts'

interface Row {
  window_start: number
  hit_count: number
}

function memoryDb(): FeedbackD1Database {
  const rows = new Map<string, Row>()
  return {
    prepare(query: string) {
      const statement = (bound: unknown[] = []): FeedbackD1Statement => ({
        bind: (...values: unknown[]) => statement(values),
        first: async <T>() => {
          if (query.includes('SELECT')) {
            const row = rows.get(String(bound[0]))
            return (row ?? null) as T | null
          }
          return null
        },
        run: async () => {
          if (query.includes('CREATE TABLE')) return {}
          if (query.includes('DELETE')) {
            const cutoff = Number(bound[0])
            for (const [key, row] of rows) {
              if (row.window_start < cutoff) rows.delete(key)
            }
            return {}
          }
          if (query.includes('INSERT')) {
            const key = String(bound[0])
            const windowStart = Number(bound[1])
            const current = rows.get(key)
            if (!current || current.window_start !== windowStart) {
              rows.set(key, { window_start: windowStart, hit_count: 1 })
            } else {
              current.hit_count += 1
            }
          }
          return {}
        },
      })
      return statement()
    },
  }
}

describe('visitor identity', () => {
  it('keys visitors by Cloudflare connecting IP and ignores spoofable forwarded headers', () => {
    assert.equal(clientIpFromHeaders({
      cfConnectingIp: '203.0.113.10',
      hostname: 'chinesenamegenerator.app',
    }), '203.0.113.10')
    assert.equal(clientIpFromHeaders({
      hostname: 'chinesenamegenerator.app',
    }), 'unknown')
  })

  it('stores a keyed HMAC rather than a raw or plain hash of the IP', async () => {
    const material = rateLimitHmacMaterial({ NOTION_TOKEN: 'token-a' })
    const other = rateLimitHmacMaterial({ NOTION_TOKEN: 'token-b' })
    const first = await hmacRateLimitKey('203.0.113.10', material)
    const again = await hmacRateLimitKey('203.0.113.10', material)
    const differentIp = await hmacRateLimitKey('203.0.113.11', material)
    const differentKey = await hmacRateLimitKey('203.0.113.10', other)
    assert.equal(first, again)
    assert.notEqual(first, '203.0.113.10')
    assert.notEqual(first, differentIp)
    assert.notEqual(first, differentKey)
    assert.match(first, /^[a-f0-9]{64}$/)
  })
})

describe('consumeFeedbackRateLimit', () => {
  it('allows a visitor up to the per-visitor cap, then blocks', async () => {
    resetFeedbackRateLimitMemory()
    const db = memoryDb()
    const now = Date.UTC(2026, 11, 29, 3, 0, 0)
    for (let i = 0; i < FEEDBACK_VISITOR_LIMIT; i += 1) {
      const result = await consumeFeedbackRateLimit({ db, visitorKey: 'visitor-a', now })
      assert.equal(result.allowed, true)
    }
    const blocked = await consumeFeedbackRateLimit({ db, visitorKey: 'visitor-a', now })
    assert.equal(blocked.allowed, false)
    const other = await consumeFeedbackRateLimit({ db, visitorKey: 'visitor-b', now })
    assert.equal(other.allowed, true)
  })

  it('does not increment the global cap after a visitor is already over their own limit', async () => {
    resetFeedbackRateLimitMemory()
    const db = memoryDb()
    const now = Date.UTC(2026, 11, 29, 6, 0, 0)
    for (let i = 0; i < FEEDBACK_VISITOR_LIMIT; i += 1) {
      await consumeFeedbackRateLimit({ db, visitorKey: 'noisy', now })
    }
    const globalBefore = await peekFeedbackRateLimitCount({ db, bucket: 'global', now })
    assert.equal(globalBefore, FEEDBACK_VISITOR_LIMIT)

    for (let i = 0; i < 8; i += 1) {
      const blocked = await consumeFeedbackRateLimit({ db, visitorKey: 'noisy', now })
      assert.equal(blocked.allowed, false)
    }

    const globalAfter = await peekFeedbackRateLimitCount({ db, bucket: 'global', now })
    assert.equal(globalAfter, FEEDBACK_VISITOR_LIMIT)

    const other = await consumeFeedbackRateLimit({ db, visitorKey: 'quiet', now })
    assert.equal(other.allowed, true)
  })

  it('enforces a global cap across visitors', async () => {
    resetFeedbackRateLimitMemory()
    const db = memoryDb()
    const now = Date.UTC(2026, 11, 29, 4, 0, 0)
    for (let i = 0; i < FEEDBACK_GLOBAL_LIMIT; i += 1) {
      const result = await consumeFeedbackRateLimit({ db, visitorKey: `visitor-${i}`, now })
      assert.equal(result.allowed, true)
    }
    const blocked = await consumeFeedbackRateLimit({ db, visitorKey: 'visitor-overflow', now })
    assert.equal(blocked.allowed, false)
  })

  it('falls back to isolate memory when D1 is unavailable', async () => {
    resetFeedbackRateLimitMemory()
    const now = Date.UTC(2026, 11, 29, 5, 0, 0)
    for (let i = 0; i < FEEDBACK_VISITOR_LIMIT; i += 1) {
      const result = await consumeFeedbackRateLimit({ visitorKey: 'local', now })
      assert.equal(result.allowed, true)
    }
    const blocked = await consumeFeedbackRateLimit({ visitorKey: 'local', now })
    assert.equal(blocked.allowed, false)
  })
})
