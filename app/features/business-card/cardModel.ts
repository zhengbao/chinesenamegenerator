import type { ChineseName } from '../../shared/name/types'

export const BUSINESS_CARD_PNG = { width: 1050, height: 600 } as const
export const BUSINESS_CARD_PDF_PT = { width: 252, height: 144 } as const
export const SQUARE_CARD_PNG = { width: 1080, height: 1080 } as const
export const STORY_CARD_PNG = { width: 1080, height: 1920 } as const

export type CardCategory = 'business' | 'share'
export type CardFormat = 'business' | 'square' | 'story'
export type PaletteId = 'ivory' | 'celadon' | 'ink' | 'vermilion'

export interface CardPalette {
  id: PaletteId
  label: string
  labelZh: string
  bg: string
  fg: string
  muted: string
  accent: string
  frame: string
  seal: string
  sealFg: string
}

export interface SealGrid {
  right: string[]
  left: string[]
}

const TONE_STRIP: Record<string, string> = {
  ā: 'a', á: 'a', ǎ: 'a', à: 'a',
  ē: 'e', é: 'e', ě: 'e', è: 'e',
  ī: 'i', í: 'i', ǐ: 'i', ì: 'i',
  ō: 'o', ó: 'o', ǒ: 'o', ò: 'o',
  ū: 'u', ú: 'u', ǔ: 'u', ù: 'u',
  ǖ: 'ü', ǘ: 'ü', ǚ: 'ü', ǜ: 'ü',
}

function capitalizeSyllable(syllable: string): string {
  const trimmed = syllable.trim()
  if (!trimmed || trimmed === '—') return trimmed
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase()
}

function startsWithAoe(syllable: string): boolean {
  const first = syllable.trim().charAt(0).toLowerCase()
  const plain = TONE_STRIP[first] || first
  return plain === 'a' || plain === 'o' || plain === 'e'
}

function joinWord(syllables: string[]): string {
  const cleaned = syllables.map((item) => item.trim()).filter(Boolean)
  if (!cleaned.length) return ''
  let word = capitalizeSyllable(cleaned[0])
  for (let i = 1; i < cleaned.length; i += 1) {
    const next = cleaned[i].toLowerCase()
    word += startsWithAoe(next) ? `'${next}` : next
  }
  return word
}

function orderedSyllables(name: ChineseName, characters: string, offset: number): string[] {
  return [...characters].map((character, index) => {
    const detail = name.charactersDetail?.[offset + index]
    if (detail?.character === character && detail.pinyin) return detail.pinyin
    const fallback = name.charactersDetail?.find((item) => item.character === character)
    return fallback?.pinyin || ''
  })
}

/** Format pinyin as `Wáng Míng'ān` for cards. */
export function formatCardPinyin(name: ChineseName): string {
  const surnameChars = [...(name.surname || '')]
  const surname = joinWord(orderedSyllables(name, name.surname, 0))
  const given = joinWord(orderedSyllables(name, name.givenName, surnameChars.length))
  if (surname && given) return `${surname} ${given}`
  if (surname || given) return surname || given
  return name.pinyin
    .split(/\s+/)
    .filter(Boolean)
    .map((part, index) => (index === 0 ? capitalizeSyllable(part) : part.toLowerCase()))
    .join(' ')
}

function shortMeaning(meaning: string): string {
  const cleaned = meaning.replace(/\s+/g, ' ').trim()
  if (!cleaned || cleaned === 'surname' || cleaned === 'character') return ''
  return cleaned.split(/[;,]/)[0].trim()
}

/** Character-by-character gloss for the given name, e.g. `明 (míng) bright · 安 (ān) peace`. */
export function formatCharacterMeanings(name: ChineseName): string {
  const surnameLen = [...(name.surname || '')].length
  const given = (name.charactersDetail || []).slice(surnameLen)
  const rows = (given.length ? given : (name.charactersDetail || [])).map((item) => {
    const pinyin = (item.pinyin || '').trim().toLowerCase()
    const meaning = shortMeaning(item.meaning || '')
    if (pinyin && meaning) return `${item.character} (${pinyin}) ${meaning}`
    if (pinyin) return `${item.character} (${pinyin})`
    if (meaning) return `${item.character} ${meaning}`
    return item.character
  })
  return rows.join(' · ')
}

/**
 * Traditional 2×2 seal grid, right column first, top to bottom.
 * 3-character: [Surname, 印] / [Given1, Given2]
 * 2-character: [Surname, Given] / [之, 印]
 * 4-character: [Sur1, Sur2] / [Given1, Given2]
 */
export function sealGrid(surname: string, givenName: string): SealGrid {
  const sur = [...surname]
  const given = [...givenName]
  const total = sur.length + given.length

  if (sur.length >= 2 && given.length >= 2) {
    return { right: [sur[0], sur[1]], left: [given[0], given[1]] }
  }
  if (total === 3 && sur.length === 1 && given.length === 2) {
    return { right: [sur[0], '印'], left: [given[0], given[1]] }
  }
  if (total === 3 && sur.length === 2 && given.length === 1) {
    return { right: [sur[0], sur[1]], left: [given[0], '印'] }
  }
  if (total === 2) {
    return { right: [sur[0] || given[0] || '', given[0] || sur[1] || ''], left: ['之', '印'] }
  }
  if (total === 1) {
    return { right: [sur[0] || given[0] || '印'], left: ['印'] }
  }
  if (total >= 4) {
    const all = [...sur, ...given]
    return { right: [all[0], all[1]], left: [all[2], all[3]] }
  }
  return { right: sur.length ? sur : ['印'], left: given.length ? given : ['印'] }
}

export function toSealGlyph(character: string, s2t: Record<string, string>): string {
  return s2t[character] || character
}

export function formatSize(format: CardFormat): { width: number, height: number } {
  if (format === 'square') return SQUARE_CARD_PNG
  if (format === 'story') return STORY_CARD_PNG
  return BUSINESS_CARD_PNG
}
