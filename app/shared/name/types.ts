export type NameSource = 'generated' | 'manual'

export type NameTrait =
  | 'calm'
  | 'lively'
  | 'gentle'
  | 'bold'
  | 'wise'
  | 'creative'
  | 'warm'
  | 'independent'
  | 'resilient'
  | 'graceful'

export type FiveElement = 'wood' | 'fire' | 'earth' | 'metal' | 'water'

export type NameStyle = 'modern' | 'classical' | 'poetic' | 'neutral'

export type NameGender = 'feminine' | 'masculine' | 'neutral'

export interface CharacterGloss {
  character: string
  pinyin: string
  meaning: string
}

/** Curated given-name character with pairing metadata. */
export interface GivenCharacter extends CharacterGloss {
  tone: 1 | 2 | 3 | 4 | 5
  traits: NameTrait[]
  keywords: string[]
  element: FiveElement
  style: NameStyle
  gender: NameGender
  easyPronunciation: boolean
}

export interface ChineseName {
  /** Full name in Chinese characters, surname first. */
  characters: string
  surname: string
  givenName: string
  /** Tone-marked pinyin for the full name. */
  pinyin: string
  /** Short English gloss of the full name. */
  meaning: string
  englishName: string
  source: NameSource
  charactersDetail: CharacterGloss[]
}
