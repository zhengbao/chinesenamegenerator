import {
  getStatsDb,
  utcDateStamp,
  validateTrackPayload,
} from '../../utils/statsDb'

const UPSERT_PREFERENCE = `
INSERT INTO preference_counts (category, item_key, item_meta, count, updated_at)
VALUES (?, ?, ?, 1, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
ON CONFLICT(category, item_key) DO UPDATE SET
  count = count + 1,
  item_meta = COALESCE(excluded.item_meta, preference_counts.item_meta),
  updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
`

const UPSERT_DAILY = `
INSERT INTO daily_stats (stat_date, category, item_key, count)
VALUES (?, ?, ?, 1)
ON CONFLICT(stat_date, category, item_key) DO UPDATE SET
  count = count + 1
`

export default defineEventHandler(async (event) => {
  const db = getStatsDb(event)
  if (!db) {
    return { ok: true, skipped: true }
  }

  const body = await readBody(event)
  const events = validateTrackPayload(body)
  if (!events.length) {
    return { ok: true }
  }

  const statDate = utcDateStamp()
  const statements = events.flatMap((item) => [
    db.prepare(UPSERT_PREFERENCE).bind(item.category, item.key, item.metaJson),
    db.prepare(UPSERT_DAILY).bind(statDate, item.category, item.key),
  ])

  await db.batch(statements)
  return { ok: true }
})
