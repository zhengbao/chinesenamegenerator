import type { CharacterGloss, ChineseName } from '../../shared/name/types'
import { splitChineseName } from '../../shared/name/parseName'
import { GIVEN_CHARACTERS, SURNAME_BY_ROMANIZATION, SURNAME_PINYIN } from '../../shared/name/lexicon'
import { listSurnameRecords } from '../../shared/surnames/lookup'

const COMMON_SURNAMES = listSurnameRecords().map((record) => record.character)

function hashString(input: string): number {
  let hash = 2166136261
  for (const char of input) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pick<T>(items: T[], seed: number, salt: number): T {
  return items[(seed + salt * 2654435761) % items.length]
}

function glossFor(character: string): CharacterGloss {
  const given = GIVEN_CHARACTERS.find((item) => item.character === character)
  if (given) return given
  const surnamePinyin = SURNAME_PINYIN[character]
  if (surnamePinyin) {
    return { character, pinyin: surnamePinyin, meaning: 'surname' }
  }
  return { character, pinyin: '', meaning: 'character' }
}

function uniqueGiven(seed: number): CharacterGloss[] {
  const first = pick(GIVEN_CHARACTERS, seed, 1)
  let second = pick(GIVEN_CHARACTERS, seed, 7)
  if (second.character === first.character) {
    second = pick(GIVEN_CHARACTERS, seed, 13)
  }
  // Two-character given names are the usual modern pattern.
  return [first, second]
}

export function generateChineseName(englishName: string): ChineseName {
  const cleaned = englishName.trim().replace(/\s+/g, ' ')
  const parts = cleaned.split(' ').filter(Boolean)
  const family = (parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'friend').toLowerCase()
  const seed = hashString(cleaned.toLowerCase())
  const surname = SURNAME_BY_ROMANIZATION[family] || pick(COMMON_SURNAMES, seed, 3)
  const given = uniqueGiven(seed)
  const characters = surname + given.map((item) => item.character).join('')
  const split = splitChineseName(characters)
  const detail = [...split.surname].map(glossFor).concat(given)
  const pinyin = detail.map((item) => item.pinyin || item.character).join(' ')
  const meaning = given.map((item) => item.meaning).join(', ')
  return {
    characters,
    surname: split.surname,
    givenName: split.givenName,
    pinyin,
    meaning: `Given name suggests ${meaning}.`,
    englishName: cleaned,
    source: 'generated',
    charactersDetail: detail,
  }
}

