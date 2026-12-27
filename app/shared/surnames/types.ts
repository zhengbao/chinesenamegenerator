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
  rank2013: number
  sharePercent: number
  populationThousands: number
  provinceWithMost: string
  distributionNote: string
  famousPeople: FamousPerson[]
  sources: string[]
}
