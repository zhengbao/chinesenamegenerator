export interface FamousPerson {
  name: string
  nameZh: string
  years: string
  note: string
}

export interface SurnameRecord {
  character: string
  pinyin: string
  literalMeaning: string
  origin: string
  meaningNote: string
  rank2020: number | null
  populationMillions: number | null
  populationYear: number | null
  provinceWithMost: string | null
  distributionNote: string
  famousPeople: FamousPerson[]
  sources: string[]
}
