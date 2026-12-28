import type { CharacterGloss, ChineseName } from './types'
import { splitChineseName } from './parseName'
import { GIVEN_CHARACTERS, SURNAME_PINYIN } from './lexicon'
import { fallbackPinyin } from './pinyinFallback'
import { lookupSurname } from '../surnames/lookup'

function glossFor(character: string): CharacterGloss {
  const given = GIVEN_CHARACTERS.find((item) => item.character === character)
  if (given) return given
  const record = lookupSurname(character)
  if (record) {
    return { character, pinyin: record.pinyin, meaning: record.literalMeaning }
  }
  const surnamePinyin = SURNAME_PINYIN[character]
  if (surnamePinyin) {
    return { character, pinyin: surnamePinyin, meaning: 'surname' }
  }
  const extra = EXTRA_READINGS[character]
  if (extra) return extra
  const fallback = fallbackPinyin(character)
  if (fallback) return { character, pinyin: fallback, meaning: '' }
  return { character, pinyin: '', meaning: '' }
}

const EXTRA_READINGS: Record<string, CharacterGloss> = {
  二: { character: '二', pinyin: 'èr', meaning: 'two' },
  狗: { character: '狗', pinyin: 'gǒu', meaning: 'dog' },
  老: { character: '老', pinyin: 'lǎo', meaning: 'old' },
  外: { character: '外', pinyin: 'wài', meaning: 'outside, foreign' },
  瓜: { character: '瓜', pinyin: 'guā', meaning: 'melon' },
  傻: { character: '傻', pinyin: 'shǎ', meaning: 'foolish' },
  笨: { character: '笨', pinyin: 'bèn', meaning: 'stupid' },
  丑: { character: '丑', pinyin: 'chǒu', meaning: 'ugly' },
  贱: { character: '贱', pinyin: 'jiàn', meaning: 'low, cheap' },
  死: { character: '死', pinyin: 'sǐ', meaning: 'death' },
}

/** Build a current-name record from characters the visitor typed or picked. */
export function nameFromCharacters(characters: string, englishName = ''): ChineseName | null {
  const han = [...characters.trim()].filter((ch) => /\p{Script=Han}/u.test(ch)).join('')
  if (!han || han.length > 4) return null
  const split = splitChineseName(han)
  const detail = [...han].map(glossFor)
  const pinyin = detail.map((item) => item.pinyin || '—').join(' ')
  const givenMeanings = [...split.givenName]
    .map(glossFor)
    .filter((item) => item.meaning && item.meaning !== 'surname')
    .map((item) => item.meaning)
  return {
    characters: han,
    surname: split.surname,
    givenName: split.givenName,
    pinyin,
    meaning: givenMeanings.length
      ? `Given name suggests ${givenMeanings.join(', ')}.`
      : 'No short gloss is stored for every character in this name.',
    englishName: englishName.trim(),
    source: 'manual',
    charactersDetail: detail,
  }
}
