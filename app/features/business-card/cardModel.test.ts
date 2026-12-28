import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ChineseName } from '../../shared/name/types.ts'
import {
  BUSINESS_CARD_PDF_PT,
  formatCardPinyin,
  formatCharacterMeanings,
  sealGrid,
  toSealGlyph,
} from './cardModel.ts'

function sampleName(overrides: Partial<ChineseName> = {}): ChineseName {
  return {
    characters: '王明安',
    surname: '王',
    givenName: '明安',
    pinyin: 'Wáng míng ān',
    meaning: 'Given name suggests bright, peace.',
    englishName: 'Ming',
    source: 'generated',
    charactersDetail: [
      { character: '王', pinyin: 'Wáng', meaning: 'surname' },
      { character: '明', pinyin: 'míng', meaning: 'bright' },
      { character: '安', pinyin: 'ān', meaning: 'peace' },
    ],
    ...overrides,
  }
}

describe('formatCardPinyin', () => {
  it('capitalizes surname and given name and joins a/o/e initials with an apostrophe', () => {
    assert.equal(formatCardPinyin(sampleName()), "Wáng Míng'ān")
  })

  it('joins a two-syllable given name without an apostrophe when the second syllable starts with a consonant', () => {
    assert.equal(
      formatCardPinyin(sampleName({
        characters: '王子豪',
        givenName: '子豪',
        charactersDetail: [
          { character: '王', pinyin: 'wáng', meaning: 'surname' },
          { character: '子', pinyin: 'zǐ', meaning: 'child' },
          { character: '豪', pinyin: 'háo', meaning: 'heroic' },
        ],
      })),
      'Wáng Zǐháo',
    )
  })

  it('capitalizes a compound surname as one word', () => {
    assert.equal(
      formatCardPinyin(sampleName({
        characters: '欧阳明安',
        surname: '欧阳',
        givenName: '明安',
        charactersDetail: [
          { character: '欧', pinyin: 'ōu', meaning: 'surname' },
          { character: '阳', pinyin: 'yáng', meaning: 'surname' },
          { character: '明', pinyin: 'míng', meaning: 'bright' },
          { character: '安', pinyin: 'ān', meaning: 'peace' },
        ],
      })),
      "Ōuyáng Míng'ān",
    )
  })
})

describe('formatCharacterMeanings', () => {
  it('builds a character-by-character gloss from given-name details', () => {
    assert.equal(
      formatCharacterMeanings(sampleName()),
      '明 (míng) bright · 安 (ān) peace',
    )
  })
})

describe('sealGrid', () => {
  it('lays out a 3-character name as surname+印 over the two given characters', () => {
    assert.deepEqual(sealGrid('王', '明安'), {
      right: ['王', '印'],
      left: ['明', '安'],
    })
  })

  it('lays out a 2-character name with 之印 in the left column', () => {
    assert.deepEqual(sealGrid('王', '明'), {
      right: ['王', '明'],
      left: ['之', '印'],
    })
  })

  it('lays out a 4-character compound-surname name as surname over given name', () => {
    assert.deepEqual(sealGrid('欧阳', '明安'), {
      right: ['欧', '阳'],
      left: ['明', '安'],
    })
  })
})

describe('toSealGlyph', () => {
  it('maps a simplified character to the traditional form used by the seal font', () => {
    assert.equal(toSealGlyph('国', { 国: '國' }), '國')
  })

  it('keeps the original character when no mapping exists', () => {
    assert.equal(toSealGlyph('王', { 国: '國' }), '王')
  })
})

describe('BUSINESS_CARD_PDF_PT', () => {
  it('uses the standard US business-card page size of 3.5 by 2 inches', () => {
    assert.deepEqual(BUSINESS_CARD_PDF_PT, { width: 252, height: 144 })
  })
})
