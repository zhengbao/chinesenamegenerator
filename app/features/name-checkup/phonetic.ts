import type { ChineseName } from '../../shared/name/types'
import { stripPinyinTone } from '../../shared/name/phonetics'
import { readingFor } from './readings'
import type { CheckSeverity } from './sensitive'
import { isKnownChineseSurname } from './surnames'

export interface PhoneticHit {
  severity: Exclude<CheckSeverity, 'pass'>
  title: string
  explanation: string
  replacements: string[]
}

interface AvoidRule {
  keys: string[]
  title: string
  explanation: string
}

const AVOID_RULES: AvoidRule[] = [
  {
    keys: ['nige', 'neige'],
    title: 'English racial-slur sound-alike',
    explanation: 'The syllables ni ge / nei ge are ordinary in Chinese, but in English-speaking settings the pronunciation can sound uncomfortably close to a severe English racial slur. Choose a different given name for school, work, or travel.',
  },
  {
    keys: ['fuke', 'fake'],
    title: 'English profanity sound-alike',
    explanation: 'The syllables fu ke / fa ke can be heard in English as a common vulgar swear. The Chinese characters may be innocent, but the Latin reading is not safe in English-speaking settings.',
  },
  {
    keys: ['biqi'],
    title: 'English profanity sound-alike',
    explanation: 'The syllables bi qi can sound close to an English vulgar insult. Prefer a given name whose unaccented pinyin does not invite that reading.',
  },
  {
    keys: ['dike'],
    title: 'English profanity sound-alike',
    explanation: 'The syllables di ke can sound close to an English vulgar word. Prefer a clearer given name for English-speaking classrooms and workplaces.',
  },
  {
    keys: ['shite'],
    title: 'English profanity sound-alike',
    explanation: 'The syllables shi te can sound close to an English vulgar word. Prefer a given name whose Latin spelling is less likely to draw jokes.',
  },
  {
    keys: ['kake', 'keke'],
    title: 'English vulgar sound-alike',
    explanation: 'The syllables ka ke / ke ke can be heard in English as crude slang. Prefer a given name whose unaccented pinyin is less likely to be joked about.',
  },
]

const CAUTION_SYLLABLES: Record<string, string> = {
  shi: 'Shi',
  fu: 'Fu',
  dong: 'Dong',
  wang: 'Wang',
  ho: 'Ho',
  long: 'Long',
  he: 'He',
  you: 'You',
  pei: 'Pei',
  yu: 'Yu',
}

function withSurname(surname: string, givens: string[]): string[] {
  if (surname && isKnownChineseSurname(surname)) {
    return givens.map((given) => surname + given)
  }
  return ['王明安', '李嘉宁', '张清和', '王雨桐']
}

function syllablesOf(characters: string): string[] {
  return [...characters].map((character) => stripPinyinTone(readingFor(character)).replace(/ü/g, 'v'))
}

function adjacentPairs(syllables: string[]): string[] {
  const pairs: string[] = []
  for (let index = 0; index < syllables.length - 1; index += 1) {
    const left = syllables[index]
    const right = syllables[index + 1]
    if (left && right) pairs.push(left + right)
  }
  return pairs
}

function hardSoundNotes(givenName: string): string[] {
  const notes: string[] = []
  for (const character of givenName) {
    const raw = readingFor(character)
    if (!raw) continue
    const lower = raw.toLowerCase()
    const hasUmlaut = /[üǖǘǚǜ]/.test(lower) || /u\u0308/.test(lower.normalize('NFD'))
    const plain = stripPinyinTone(raw)
    const flags: string[] = []
    if (/^(zh|ch|sh)/.test(plain)) flags.push(plain.slice(0, 2))
    else if (/^r/.test(plain)) flags.push('r')
    else if (/^q/.test(plain)) flags.push('q')
    else if (/^x/.test(plain)) flags.push('x')
    if (hasUmlaut) flags.push('ü')
    if (flags.length) notes.push(`${character} (${raw}: ${flags.join(', ')})`)
  }
  return notes
}

export function findPhoneticHits(name: ChineseName): PhoneticHit[] {
  const hits: PhoneticHit[] = []
  const syllables = syllablesOf(name.characters)
  const pairs = adjacentPairs(syllables)
  const replacements = withSurname(name.surname, ['明安', '嘉宁', '清和', '雨桐'])

  for (const rule of AVOID_RULES) {
    const matched = rule.keys.find((key) => pairs.includes(key))
    if (!matched) continue
    hits.push({
      severity: 'avoid',
      title: rule.title,
      explanation: `${rule.explanation} Matched reading: ${matched}.`,
      replacements,
    })
  }

  const cautionSeen = new Set<string>()
  for (const syllable of syllables) {
    const label = CAUTION_SYLLABLES[syllable]
    if (!label || cautionSeen.has(syllable)) continue
    cautionSeen.add(syllable)
    hits.push({
      severity: 'caution',
      title: `English reading of ${label}`,
      explanation: `The syllable ${label} is completely normal and respected in Chinese. In English-speaking workplaces or schools, the unaccented Latin spelling ${label} can be misread or joked about. That is a spelling issue in English, not a problem with the Chinese name itself.`,
      replacements: [],
    })
  }

  return hits
}

export function pronunciationDifficulty(name: ChineseName): {
  severity: CheckSeverity
  explanation: string
} {
  const notes = hardSoundNotes(name.givenName || name.characters)
  if (!notes.length) {
    return {
      severity: 'pass',
      explanation: 'The given name avoids the Mandarin sounds English speakers most often struggle with (zh, ch, sh, r, q, x, ü), so it is relatively easy to pronounce from pinyin.',
    }
  }
  return {
    severity: 'caution',
    explanation: `The given name includes Mandarin sounds that English speakers often find hard: ${notes.join('; ')}. The name can still be used; learners may need a short pronunciation note.`,
  }
}
