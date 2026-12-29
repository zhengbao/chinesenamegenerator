import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { FEEDBACK_GLOBAL_LIMIT, FEEDBACK_VISITOR_LIMIT } from '../../shared/feedback/limits.ts'
import type { FeedbackD1Database, FeedbackD1Statement } from './feedbackEnv.ts'
import {
  consumeFeedbackRateLimit,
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
