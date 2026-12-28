export interface FaqItem {
  question: string
  answer: string
}

export const HOME_FAQ: FaqItem[] = [
  {
    question: 'How do I generate a Chinese name from an English name?',
    answer: 'Enter an English name and the generator offers several Chinese candidates with pinyin, a short meaning, and a pairing note. You can also use the guided builder to choose length, gender feel, personality, and a preferred surname.',
  },
  {
    question: 'Should I just transliterate my English name into Chinese characters?',
    answer: 'Usually no. A natural Chinese name uses a real surname plus a given name with meaning. Sound-alike strings such as 迈克尔 read as transliterations, not as names a native speaker would choose.',
  },
  {
    question: 'What does Name Checkup look for?',
    answer: 'Name Checkup reviews sensitive or offensive wording, surname authenticity, homophones, gender and generational feel, and English-ear pronunciation traps. For example, 尼格 can sound uncomfortably close to a severe English racial slur even though the characters themselves are ordinary.',
  },
  {
    question: 'Where do the surname rankings come from?',
    answer: 'The top 100 surnames follow the Ministry of Public Security 2020 National Name Report. The leading province for each surname comes from Table 4 of the 2021 National Name Report. Population figures appear only when an official report published them.',
  },
  {
    question: 'Why do some Chinese surnames share the same pinyin spelling?',
    answer: 'Tone-stripped pinyin collapses distinct surnames such as 王 Wáng and 汪 Wāng, or 秦 Qín and 覃 Qín. Each surname on this site has its own page, and lower-ranked homophones use a rank suffix in the URL so the pages stay unique.',
  },
]
