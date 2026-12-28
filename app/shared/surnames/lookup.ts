import records from './records.json'
import type { SurnameRecord } from './types'

const VARIANT_TO_CANONICAL: Record<string, string> = {
  萧: '肖',
  蕭: '肖',
  傅: '付',
  阎: '闫',
  閻: '闫',
  閆: '闫',
}

const byCharacter = new Map<string, SurnameRecord>(
  (records as SurnameRecord[]).map((record) => [record.character, record]),
)

export function canonicalSurname(surname: string): string {
  return VARIANT_TO_CANONICAL[surname] ?? surname
}

export function lookupSurname(surname: string): SurnameRecord | null {
  if (!surname) return null
  const direct = byCharacter.get(surname)
  if (direct) return direct
  const canonical = canonicalSurname(surname)
  if (canonical !== surname) return byCharacter.get(canonical) ?? null
  return null
}

export function listSurnameRecords(): SurnameRecord[] {
  return records as SurnameRecord[]
}

export function listTopSurnames(): SurnameRecord[] {
  const byRank = new Map<number, SurnameRecord>()
  for (const record of records as SurnameRecord[]) {
    if (record.rank2020 === null) continue
    // Variant writings such as 萧 share a rank with the official 2020 form.
    // Keep the first record for each rank so the picker stays at 100 surnames.
    if (!byRank.has(record.rank2020)) byRank.set(record.rank2020, record)
  }
  return [...byRank.values()].sort((a, b) => (a.rank2020 ?? 999) - (b.rank2020 ?? 999))
}

export const SURNAME_DATA_COVERAGE = listTopSurnames().length
