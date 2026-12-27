export type NameSource = 'generated' | 'manual'

export interface CharacterGloss {
  character: string
  pinyin: string
  meaning: string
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
