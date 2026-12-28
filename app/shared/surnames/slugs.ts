import { stripPinyinTone } from '../name/phonetics'
import { listTopSurnames } from './lookup'
import type { SurnameRecord } from './types'

/** ASCII slug pinyin: ü becomes v so 吕 stays distinct from 卢 / 陆. */
export function asciiSurnamePinyin(pinyin: string): string {
  const withV = pinyin
    .replace(/ü/gi, 'v')
    .replace(/ǖ|ǘ|ǚ|ǜ/gi, 'v')
    .normalize('NFD')
    .replace(/u\u0308/gi, 'v')
  return stripPinyinTone(withV).replace(/[^a-z]/g, '')
}

function buildSlugMaps(): {
  bySlug: Map<string, SurnameRecord>
  byCharacter: Map<string, string>
} {
  const records = listTopSurnames()
  const groups = new Map<string, SurnameRecord[]>()
  for (const record of records) {
    const key = asciiSurnamePinyin(record.pinyin)
    const list = groups.get(key) ?? []
    list.push(record)
    groups.set(key, list)
  }

  const bySlug = new Map<string, SurnameRecord>()
  const byCharacter = new Map<string, string>()

  for (const [pinyin, group] of groups) {
    const ranked = [...group].sort((a, b) => (a.rank2020 ?? 999) - (b.rank2020 ?? 999))
    ranked.forEach((record, index) => {
      const slug = index === 0 ? pinyin : `${pinyin}-${record.rank2020}`
      if (bySlug.has(slug)) {
        throw new Error(`Duplicate surname slug: ${slug}`)
      }
      bySlug.set(slug, record)
      byCharacter.set(record.character, slug)
    })
  }

  if (bySlug.size !== records.length) {
    throw new Error(`Expected ${records.length} unique surname slugs, got ${bySlug.size}`)
  }
  return { bySlug, byCharacter }
}

const SLUGS = buildSlugMaps()

export function surnameSlug(character: string): string | null {
  return SLUGS.byCharacter.get(character) ?? null
}

export function surnameBySlug(slug: string): SurnameRecord | null {
  return SLUGS.bySlug.get(slug) ?? null
}

export function listSurnameSlugs(): Array<{ slug: string, record: SurnameRecord }> {
  return [...SLUGS.bySlug.entries()]
    .map(([slug, record]) => ({ slug, record }))
    .sort((a, b) => (a.record.rank2020 ?? 999) - (b.record.rank2020 ?? 999))
}

export function assertUniqueSurnameSlugs(): { count: number, slugs: string[] } {
  const slugs = listSurnameSlugs().map((item) => item.slug)
  const unique = new Set(slugs)
  if (unique.size !== slugs.length || slugs.length !== 100) {
    throw new Error(`Surname slug collision or wrong count: ${slugs.length} slugs, ${unique.size} unique`)
  }
  return { count: slugs.length, slugs }
}

assertUniqueSurnameSlugs()
