import records from './records.json'
import type { SurnameRecord } from './types'

const byCharacter = new Map<string, SurnameRecord>(
  (records as SurnameRecord[]).map((record) => [record.character, record]),
)

export function lookupSurname(surname: string): SurnameRecord | null {
  if (!surname) return null
  return byCharacter.get(surname) ?? null
}

export function listSurnameRecords(): SurnameRecord[] {
  return records as SurnameRecord[]
}

export const SURNAME_DATA_COVERAGE = (records as SurnameRecord[]).length
