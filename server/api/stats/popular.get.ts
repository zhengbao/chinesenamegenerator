import { getStatsDb, parseItemMeta } from '../../utils/statsDb'

interface CountRow {
  item_key: string
  item_meta: string | null
  count: number
}

interface RankedItem {
  key: string
  count: number
  pinyin?: string
  slug?: string
}

const EMPTY = {
  totalGenerations: 0,
  topSurnames: [] as RankedItem[],
  topGivenNames: [] as RankedItem[],
  topFullNames: [] as RankedItem[],
  topStyles: [] as RankedItem[],
  topElements: [] as RankedItem[],
}

function toRanked(rows: CountRow[], includeMeta: boolean): RankedItem[] {
  return rows.map((row) => {
    const item: RankedItem = { key: row.item_key, count: Number(row.count) || 0 }
    if (!includeMeta) return item
    const meta = parseItemMeta(row.item_meta)
    if (meta.pinyin) item.pinyin = meta.pinyin
    if (meta.slug) item.slug = meta.slug
    return item
  })
}

async function topItems(
  db: NonNullable<ReturnType<typeof getStatsDb>>,
  category: string,
  limit: number,
): Promise<CountRow[]> {
  const result = await db
    .prepare(
      `SELECT item_key, item_meta, count
       FROM preference_counts
       WHERE category = ?
       ORDER BY count DESC, item_key ASC
       LIMIT ?`,
    )
    .bind(category, limit)
    .all<CountRow>()
  return result.results ?? []
}

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'public, max-age=60, s-maxage=60')

  const db = getStatsDb(event)
  if (!db) {
    return EMPTY
  }

  const [surnames, givenNames, fullNames, styles, elements, modeTotal] = await Promise.all([
    topItems(db, 'surname', 10),
    topItems(db, 'given_name', 10),
    topItems(db, 'full_name', 10),
    topItems(db, 'style', 6),
    topItems(db, 'element', 6),
    db
      .prepare(`SELECT COALESCE(SUM(count), 0) AS total FROM preference_counts WHERE category = ?`)
      .bind('mode')
      .first<{ total: number }>(),
  ])

  return {
    totalGenerations: Number(modeTotal?.total) || 0,
    topSurnames: toRanked(surnames, true),
    topGivenNames: toRanked(givenNames, true),
    topFullNames: toRanked(fullNames, true),
    topStyles: toRanked(styles, false),
    topElements: toRanked(elements, false),
  }
})
