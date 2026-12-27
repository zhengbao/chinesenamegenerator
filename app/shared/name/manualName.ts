import type { CharacterGloss, ChineseName } from './types'
import { splitChineseName } from './parseName'
import { GIVEN_CHARACTERS, SURNAME_PINYIN } from './lexicon'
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
  return { character, pinyin: '', meaning: '' }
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
