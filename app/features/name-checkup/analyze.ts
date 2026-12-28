import type { ChineseName } from '../../shared/name/types'
import { lookupGivenCharacter } from '../../shared/name/lexicon'
import { findSensitiveHits, type CheckSeverity } from './sensitive'
import { isKnownChineseSurname, isTopSurname, looksJapanese, similarSurnames } from './surnames'
import { plainName, toneOf } from './readings'
import { findPhoneticHits, pronunciationDifficulty } from './phonetic'

export interface NameSuggestion {
  label: string
  characters: string
}

export interface CheckCard {
  id: string
  title: string
  severity: CheckSeverity
  explanation: string
  suggestions: NameSuggestion[]
}

export interface CheckupReport {
  verdict: 'Looks natural' | 'A few things to watch' | 'Strongly avoid — sensitive or offensive'
  overall: CheckSeverity
  cards: CheckCard[]
}

const TRANSLITERATION_NAMES = [
  '迈克尔', '迈克', '艾米莉', '艾米', '约翰', '大卫', '汤姆', '玛丽', '杰克',
  '露西', '安娜', '彼得', '威廉', '伊丽莎白', '亚历山大', '克里斯', '詹姆',
  '莎拉', '艾玛', '索菲', '尼古拉斯', '史蒂文', '安德鲁', '约瑟夫', '理查',
  '乔治', '亨利', '查理', '汤姆森', '约翰逊', '威廉姆', '凯特', '琳达',
]

const DATED_GIVEN = [
  '建国', '建军', '建华', '丽红', '梅兰', '美丽', '翠花', '秀英', '桂英',
  '淑芬', '卫东', '红卫', '铁柱', '狗剩', '招娣', '来娣',
]

const FEMININE_HINTS = new Set([...'婷婉淑娟丽娜芳燕玲红梅兰菊凤娥英秀珍慧静雅欣怡悦萱薇琪瑶琳'])
const MASCULINE_HINTS = new Set([...'伟强勇刚军峰鹏龙飞浩宇杰斌辉明建国华'])

function suggestionsFrom(names: string[]): NameSuggestion[] {
  return names.map((characters) => ({
    label: `Use ${characters}`,
    characters,
  }))
}

function safeGiven(givenName: string): string {
  if (!givenName) return '明安'
  if (/[狗屎贱丑死瓜傻笨鬼外二]/.test(givenName)) return '明安'
  if (givenName.length > 2) return givenName.slice(0, 2)
  return givenName
}

function sensitiveCard(name: ChineseName): CheckCard {
  const hits = findSensitiveHits(
    name.characters,
    name.surname,
    name.givenName,
    plainName(name.characters),
  )
  if (!hits.length) {
    return {
      id: 'sensitive',
      title: 'Sensitive or offensive content',
      severity: 'pass',
      explanation: 'No slur, insult, joke-name, or well-known vulgar homophone was found in this name.',
      suggestions: [],
    }
  }
  const worst = hits.some((hit) => hit.severity === 'avoid') ? 'avoid' : 'caution'
  const explanation = hits.map((hit) => `${hit.title}. ${hit.explanation}`).join(' ')
  const replacements = [...new Set(hits.flatMap((hit) => hit.replacements))]
  return {
    id: 'sensitive',
    title: 'Sensitive or offensive content',
    severity: worst,
    explanation,
    suggestions: suggestionsFrom(replacements.slice(0, 4)),
  }
}

function surnameCard(name: ChineseName): CheckCard {
  const surname = name.surname
  if (looksJapanese(name.characters, surname)) {
    return {
      id: 'surname',
      title: 'Surname authenticity',
      severity: 'caution',
      explanation: `${surname} looks Japanese rather than a common Chinese surname. For a Chinese name, choose a real Chinese family name so the full name is read correctly.`,
      suggestions: suggestionsFrom(similarSurnames(surname).map((item) => item + safeGiven(name.givenName))),
    }
  }
  if (isTopSurname(surname) || isKnownChineseSurname(surname)) {
    const known = isTopSurname(surname)
      ? `${surname} is a recognized Chinese surname in the official top-100 or its common variants.`
      : `${surname} is a real Chinese surname, though it sits outside the official 2020 top 100.`
    return {
      id: 'surname',
      title: 'Surname authenticity',
      severity: isTopSurname(surname) ? 'pass' : 'caution',
      explanation: known,
      suggestions: isTopSurname(surname)
        ? []
        : suggestionsFrom(['王', '李', '张'].map((item) => item + safeGiven(name.givenName))),
    }
  }
  return {
    id: 'surname',
    title: 'Surname authenticity',
    severity: 'caution',
    explanation: `${surname || 'This first character'} is not in the common Chinese surname lists used by this site. Native speakers may not read it as a family name.`,
    suggestions: suggestionsFrom(similarSurnames(surname).map((item) => item + safeGiven(name.givenName))),
  }
}

function homophoneCard(name: ChineseName): CheckCard {
  const hits = findSensitiveHits(
    name.characters,
    name.surname,
    name.givenName,
    plainName(name.characters),
  ).filter((hit) => /Homophone|pun|Sounds close/.test(hit.title))
  const tones = [...name.characters].map(toneOf).filter((tone) => tone >= 1 && tone <= 4)
  const monotone = tones.length >= 2 && tones.every((tone) => tone === tones[0])
  if (!hits.length && !monotone) {
    return {
      id: 'homophone',
      title: 'Awkward homophones and tone balance',
      severity: 'pass',
      explanation: 'No well-known surname-plus-given-name pun was found, and the tones are not all identical.',
      suggestions: [],
    }
  }
  const parts: string[] = []
  if (hits.length) parts.push(hits.map((hit) => hit.explanation).join(' '))
  if (monotone) {
    parts.push(`Every syllable uses tone ${tones[0]}, which can sound monotonous when the full name is spoken.`)
  }
  const replacements = hits.flatMap((hit) => hit.replacements)
  if (monotone && !replacements.length) {
    replacements.push(`${name.surname}明安`, `${name.surname}清和`, `${name.surname}嘉宁`)
  }
  return {
    id: 'homophone',
    title: 'Awkward homophones and tone balance',
    severity: hits.some((hit) => hit.severity === 'avoid') ? 'avoid' : 'caution',
    explanation: parts.join(' '),
    suggestions: suggestionsFrom([...new Set(replacements)].slice(0, 4)),
  }
}

function naturalnessCard(name: ChineseName): CheckCard {
  const full = name.characters
  const given = name.givenName
  const issues: string[] = []
  const replacements: string[] = []
  if (TRANSLITERATION_NAMES.some((item) => full.includes(item) || given.includes(item))) {
    issues.push('This reads as a phonetic transliteration of a foreign name, such as 迈克尔 or 艾米莉, rather than a native Chinese given name.')
    replacements.push(`${name.surname}明安`, `${name.surname}嘉宁`, `${name.surname}清和`)
  }
  if ([...full].length >= 4 && !isKnownChineseSurname(full.slice(0, 2))) {
    issues.push('Four-character strings are often transliterations or unsplit foreign names. Most Chinese personal names are two or three characters.')
    replacements.push(`${name.surname}${given.slice(0, 2) || '明安'}`)
  }
  const unknown = [...given].filter((character) => !lookupGivenCharacter(character) && !'子然之亦'.includes(character))
  if (unknown.length && ![...given].some((character) => lookupGivenCharacter(character))) {
    issues.push(`The given-name characters ${unknown.join('、')} are uncommon in modern personal names, so people may not know how to read or explain them.`)
    replacements.push(`${name.surname}明安`, `${name.surname}文雅`)
  }
  if (/美丽|漂亮|帅哥|美女|超级|快乐|幸福美满/.test(given)) {
    issues.push('The given name is an everyday dictionary phrase rather than a conventional personal name.')
    replacements.push(`${name.surname}嘉怡`, `${name.surname}婉清`)
  }
  if (!issues.length) {
    return {
      id: 'naturalness',
      title: 'Naturalness, transliteration, and obscurity',
      severity: 'pass',
      explanation: 'The length and characters look like a normal Chinese personal name rather than a transliteration or a dictionary phrase.',
      suggestions: [],
    }
  }
  return {
    id: 'naturalness',
    title: 'Naturalness, transliteration, and obscurity',
    severity: 'caution',
    explanation: issues.join(' '),
    suggestions: suggestionsFrom([...new Set(replacements)].slice(0, 4)),
  }
}

function phoneticCard(name: ChineseName): CheckCard {
  const hits = findPhoneticHits(name)
  const avoidHits = hits.filter((hit) => hit.severity === 'avoid')
  const cautionHits = hits.filter((hit) => hit.severity === 'caution')
  if (avoidHits.length) {
    return {
      id: 'phonetic',
      title: 'English-ear pronunciation and cross-language check',
      severity: 'avoid',
      explanation: [...avoidHits, ...cautionHits].map((hit) => `${hit.title}. ${hit.explanation}`).join(' '),
      suggestions: suggestionsFrom([...new Set(avoidHits.flatMap((hit) => hit.replacements))].slice(0, 4)),
    }
  }
  if (cautionHits.length) {
    return {
      id: 'phonetic',
      title: 'English-ear pronunciation and cross-language check',
      severity: 'caution',
      explanation: cautionHits.map((hit) => hit.explanation).join(' '),
      suggestions: [],
    }
  }
  return {
    id: 'phonetic',
    title: 'English-ear pronunciation and cross-language check',
    severity: 'pass',
    explanation: 'No high-risk English sound-alike was found in adjacent syllables, and no commonly misread Latin surname spelling stood out.',
    suggestions: [],
  }
}

function pronunciationCard(name: ChineseName): CheckCard {
  const result = pronunciationDifficulty(name)
  return {
    id: 'pronunciation',
    title: 'Pronunciation difficulty for English speakers',
    severity: result.severity,
    explanation: result.explanation,
    suggestions: [],
  }
}

function vibeCard(name: ChineseName): CheckCard {
  const given = name.givenName
  const dated = DATED_GIVEN.find((item) => given.includes(item) || name.characters.includes(item))
  let feminine = 0
  let masculine = 0
  for (const character of given) {
    const meta = lookupGivenCharacter(character)
    if (meta?.gender === 'feminine' || FEMININE_HINTS.has(character)) feminine += 1
    if (meta?.gender === 'masculine' || MASCULINE_HINTS.has(character)) masculine += 1
  }
  const gender = feminine && !masculine
    ? 'Feminine'
    : masculine && !feminine
      ? 'Masculine'
      : 'Gender-neutral'
  let era = 'Modern'
  const styles = [...given].map((character) => lookupGivenCharacter(character)?.style).filter(Boolean)
  if (dated) era = 'Traditional or dated'
  else if (styles.includes('classical') && !styles.includes('modern')) era = 'Classic'
  else if (styles.includes('poetic')) era = 'Poetic / modern'
  const explanation = dated
    ? `${gender}; ${era}. ${dated} follows an older naming pattern that many younger speakers hear as belonging to an earlier generation.`
    : `${gender}; ${era}. This is a neutral readout of how the given name is likely to feel, not a rule about who may use it.`
  return {
    id: 'vibe',
    title: 'Gender and generational vibe',
    severity: dated ? 'caution' : 'pass',
    explanation,
    suggestions: dated
      ? suggestionsFrom([`${name.surname}嘉宁`, `${name.surname}雨桐`, `${name.surname}明轩`])
      : [],
  }
}

export function analyzeName(name: ChineseName, strokeCounts: Record<string, number> = {}): CheckupReport {
  const cards = [
    sensitiveCard(name),
    phoneticCard(name),
    pronunciationCard(name),
    surnameCard(name),
    homophoneCard(name),
    naturalnessCard(name),
    vibeCard(name),
  ]

  const highStroke = [...name.characters].filter((character) => (strokeCounts[character] || 0) >= 16)
  if (highStroke.length) {
    const natural = cards.find((card) => card.id === 'naturalness')
    if (natural) {
      natural.severity = natural.severity === 'pass' ? 'caution' : natural.severity
      natural.explanation += ` ${highStroke.join('、')} ${highStroke.length > 1 ? 'have' : 'has'} 16 or more strokes, which is hard to write and to explain.`
      if (!natural.suggestions.length) {
        natural.suggestions = suggestionsFrom([`${name.surname}明安`, `${name.surname}清和`])
      }
    }
  }

  const overall: CheckSeverity = cards.some((card) => card.severity === 'avoid')
    ? 'avoid'
    : cards.some((card) => card.severity !== 'pass')
      ? 'caution'
      : 'pass'
  const verdict = overall === 'avoid'
    ? 'Strongly avoid — sensitive or offensive'
    : overall === 'caution'
      ? 'A few things to watch'
      : 'Looks natural'
  return { verdict, overall, cards }
}
