import type {
  CharacterGloss,
  ChineseName,
  FiveElement,
  GivenCharacter,
  NameTrait,
} from '../../shared/name/types'
import { splitChineseName } from '../../shared/name/parseName'
import {
  GIVEN_NAME_CHARACTERS,
  SURNAME_BY_ROMANIZATION,
  SURNAME_PINYIN,
  lookupGivenCharacter,
} from '../../shared/name/lexicon'
import { listTopSurnames } from '../../shared/surnames/lookup'
import { explainPairing, pairingTags, type PairingExplanation } from './pairing'

const COMMON_SURNAMES = listTopSurnames().map((record) => record.character)
const CANDIDATE_COUNT = 4

const BLOCKED_GIVEN = new Set(['狗', '屎', '贱', '丑', '死', '瓜', '傻', '笨', '鬼', '婊', '操', '滚'])
const BLOCKED_FULL = new Set(['杜子腾', '史珍香', '范统', '吴礼', '秦寿', '杨伟', '沈京兵', '范剑', '夏建仁'])
/** Particles and everyday nouns that read as dictionary words rather than given names. */
const WEAK_GIVEN = new Set(['以', '亦', '之', '可', '田', '沙', '园', '圃', '野', '年', '白', '中', '东', '南', '北'])

function generatorPool(): GivenCharacter[] {
  return GIVEN_NAME_CHARACTERS.filter((item) => !WEAK_GIVEN.has(item.character) && !BLOCKED_GIVEN.has(item.character))
}

export interface GeneratedCandidate extends ChineseName {
  tags: string[]
  pairing: PairingExplanation
}

export interface GuidedOptions {
  length: 2 | 3
  gender: 'any' | 'feminine' | 'masculine'
  traits: NameTrait[]
  element: FiveElement | 'any'
  style: 'modern' | 'classical' | 'poetic' | 'easy'
  keyword: string
  surname: string
  salt: number
}

function hashString(input: string): number {
  let hash = 2166136261
  for (const char of input) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pick<T>(items: T[], seed: number, salt: number): T {
  return items[(seed + salt * 2654435761) % items.length]
}

function glossFor(character: string): CharacterGloss {
  const given = lookupGivenCharacter(character)
  if (given) return { character: given.character, pinyin: given.pinyin, meaning: given.meaning }
  const surnamePinyin = SURNAME_PINYIN[character]
  if (surnamePinyin) {
    return { character, pinyin: surnamePinyin, meaning: 'surname' }
  }
  return { character, pinyin: '', meaning: 'character' }
}

function keywordTokens(input: string): string[] {
  return input
    .toLowerCase()
    .split(/[^a-z\u4e00-\u9fff]+/i)
    .map((token) => token.trim())
    .filter(Boolean)
}

function genderOk(character: GivenCharacter, gender: GuidedOptions['gender']): boolean {
  if (gender === 'any') return true
  return character.gender === gender || character.gender === 'neutral'
}

function styleScore(character: GivenCharacter, style: GuidedOptions['style']): number {
  if (style === 'easy') return character.easyPronunciation ? 5 : -2
  if (character.style === style) return 4
  if (character.style === 'neutral') return 1
  return 0
}

function scoreCharacter(
  character: GivenCharacter,
  options: Pick<GuidedOptions, 'gender' | 'traits' | 'element' | 'style' | 'keyword'>,
): number {
  if (BLOCKED_GIVEN.has(character.character)) return -100
  if (!genderOk(character, options.gender)) return -20
  let score = 1
  for (const trait of options.traits) {
    if (character.traits.includes(trait)) score += 5
  }
  if (options.element !== 'any' && character.element === options.element) score += 6
  score += styleScore(character, options.style)
  const tokens = keywordTokens(options.keyword)
  for (const token of tokens) {
    if (character.keywords.some((keyword) => keyword.includes(token) || token.includes(keyword))) score += 7
    if (character.meaning.toLowerCase().includes(token)) score += 5
    if (character.character === token) score += 8
    if (character.traits.some((trait) => trait === token)) score += 4
  }
  if (options.gender !== 'any' && character.gender === options.gender) score += 3
  return score
}

function rankedPool(
  options: Pick<GuidedOptions, 'gender' | 'traits' | 'element' | 'style' | 'keyword'>,
): GivenCharacter[] {
  return generatorPool()
    .map((character) => ({ character, score: scoreCharacter(character, options) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.character.character.localeCompare(b.character.character, 'zh'))
    .map((item) => item.character)
}

function tonesClash(a: GivenCharacter, b: GivenCharacter): boolean {
  return a.tone === b.tone
}

function pairScore(first: GivenCharacter, second: GivenCharacter, options: GuidedOptions): number {
  let score = scoreCharacter(first, options) + scoreCharacter(second, options)
  if (first.character === second.character) return -100
  if (!tonesClash(first, second)) score += 3
  const shared = first.keywords.filter((keyword) => second.keywords.includes(keyword))
  score += shared.length * 2
  if (options.element !== 'any' && (first.element === options.element || second.element === options.element)) {
    score += 2
  }
  return score
}

function buildName(
  surname: string,
  given: GivenCharacter[],
  englishName: string,
  preferredElement?: FiveElement | 'any',
): GeneratedCandidate {
  const characters = surname + given.map((item) => item.character).join('')
  const split = splitChineseName(characters)
  const detail = [...split.surname].map(glossFor).concat(
    given.map((item) => ({ character: item.character, pinyin: item.pinyin, meaning: item.meaning })),
  )
  const pinyin = detail.map((item) => item.pinyin || item.character).join(' ')
  const meaning = given.map((item) => item.meaning).join(', ')
  const name: ChineseName = {
    characters,
    surname: split.surname,
    givenName: split.givenName,
    pinyin,
    meaning: `Given name suggests ${meaning}.`,
    englishName: englishName.trim(),
    source: 'generated',
    charactersDetail: detail,
  }
  if (BLOCKED_FULL.has(characters)) {
    const fallback = lookupGivenCharacter('安')
    if (fallback) return buildName(surname, [fallback], englishName, preferredElement)
  }
  return {
    ...name,
    tags: pairingTags(name),
    pairing: explainPairing(name, preferredElement),
  }
}

function resolveSurname(englishName: string, seed: number, override?: string): string {
  if (override && override !== 'auto') return override
  const cleaned = englishName.trim().replace(/\s+/g, ' ')
  const parts = cleaned.split(' ').filter(Boolean)
  const family = (parts.length > 1 ? parts[parts.length - 1] : parts[0] || 'friend').toLowerCase()
  return SURNAME_BY_ROMANIZATION[family] || pick(COMMON_SURNAMES, seed, 3)
}

function uniqueGivenPairs(seed: number, pool: GivenCharacter[], count: number, length: 2 | 3): GivenCharacter[][] {
  const source = pool.length ? pool : generatorPool()
  const results: GivenCharacter[][] = []
  const seen = new Set<string>()
  const seenSets = new Set<string>()
  let cursor = 0
  while (results.length < count && cursor < source.length * 4) {
    const first = pick(source, seed, 11 + cursor * 3)
    if (length === 2) {
      const key = first.character
      if (!seen.has(key) && !BLOCKED_GIVEN.has(first.character)) {
        seen.add(key)
        results.push([first])
      }
    } else {
      let second = pick(source, seed, 17 + cursor * 5)
      if (second.character === first.character) {
        second = pick(source, seed, 29 + cursor * 7)
      }
      const key = first.character + second.character
      const setKey = [first.character, second.character].sort().join('')
      if (
        first.character !== second.character
        && !seen.has(key)
        && !seenSets.has(setKey)
        && !BLOCKED_GIVEN.has(first.character)
        && !BLOCKED_GIVEN.has(second.character)
      ) {
        seen.add(key)
        seenSets.add(setKey)
        results.push([first, second])
      }
    }
    cursor += 1
  }
  return results
}

export function generateEnglishCandidates(
  englishName: string,
  salt = 0,
  surnameOverride?: string,
): GeneratedCandidate[] {
  const cleaned = englishName.trim().replace(/\s+/g, ' ')
  const seed = hashString(`${cleaned.toLowerCase()}#${salt}`)
  const surname = resolveSurname(cleaned, seed, surnameOverride)
  const pairs = uniqueGivenPairs(seed, generatorPool(), CANDIDATE_COUNT, 3)
  return pairs.map((given) => buildName(surname, given, cleaned))
}

export function generateGuidedCandidates(options: GuidedOptions): GeneratedCandidate[] {
  const keyword = options.keyword.trim()
  const seed = hashString([
    options.length,
    options.gender,
    options.traits.join(','),
    options.element,
    options.style,
    keyword.toLowerCase(),
    options.surname,
    options.salt,
  ].join('|'))
  const surname = options.surname && options.surname !== 'auto'
    ? options.surname
    : pick(COMMON_SURNAMES, seed, 3)
  const pool = rankedPool(options)
  const usable = pool.length >= 8 ? pool.slice(0, Math.max(24, Math.min(pool.length, 48))) : rankedPool({
    ...options,
    traits: [],
    keyword: '',
  })

  if (options.length === 2) {
    const ranked = [...usable].sort((a, b) => scoreCharacter(b, options) - scoreCharacter(a, options))
    const chosen: GivenCharacter[] = []
    const seen = new Set<string>()
    for (let i = 0; i < ranked.length && chosen.length < CANDIDATE_COUNT; i += 1) {
      const item = ranked[(i + options.salt) % ranked.length]
      if (seen.has(item.character)) continue
      seen.add(item.character)
      chosen.push(item)
    }
    return chosen.map((item) => buildName(surname, [item], '', options.element))
  }

  const pairs: Array<{ pair: GivenCharacter[], score: number }> = []
  const limit = Math.min(usable.length, 28)
  for (let i = 0; i < limit; i += 1) {
    for (let j = 0; j < limit; j += 1) {
      if (i === j) continue
      const first = usable[i]
      const second = usable[j]
      pairs.push({ pair: [first, second], score: pairScore(first, second, options) })
    }
  }
  pairs.sort((a, b) => b.score - a.score)
  const rotated = pairs.slice(options.salt % Math.max(1, Math.min(12, pairs.length)))
  const chosen: GivenCharacter[][] = []
  const seen = new Set<string>()
  const seenSets = new Set<string>()
  for (const item of rotated) {
    const key = item.pair.map((part) => part.character).join('')
    const setKey = item.pair.map((part) => part.character).sort().join('')
    if (seen.has(key) || seenSets.has(setKey)) continue
    seen.add(key)
    seenSets.add(setKey)
    chosen.push(item.pair)
    if (chosen.length >= CANDIDATE_COUNT) break
  }
  if (chosen.length < CANDIDATE_COUNT) {
    for (const pair of uniqueGivenPairs(seed, usable, CANDIDATE_COUNT, 3)) {
      const key = pair.map((part) => part.character).join('')
      if (seen.has(key)) continue
      seen.add(key)
      chosen.push(pair)
      if (chosen.length >= CANDIDATE_COUNT) break
    }
  }
  return chosen.map((given) => buildName(surname, given, '', options.element))
}

export function rebaseCandidateSurname(
  candidate: GeneratedCandidate,
  surname: string,
  preferredElement?: FiveElement | 'any',
): GeneratedCandidate {
  const given = [...candidate.givenName]
    .map((character) => lookupGivenCharacter(character))
    .filter((item): item is GivenCharacter => Boolean(item))
  if (given.length === [...candidate.givenName].length && given.length) {
    return buildName(surname, given, candidate.englishName, preferredElement)
  }
  const characters = surname + candidate.givenName
  const split = splitChineseName(characters)
  const detail = [...characters].map(glossFor)
  const next: ChineseName = {
    ...candidate,
    characters,
    surname: split.surname,
    givenName: split.givenName,
    pinyin: detail.map((item) => item.pinyin || '—').join(' '),
    charactersDetail: detail,
  }
  return {
    ...next,
    tags: pairingTags(next),
    pairing: explainPairing(next, preferredElement),
  }
}

/** Kept for any caller that still expects a single deterministic result. */
export function generateChineseName(englishName: string): ChineseName {
  return generateEnglishCandidates(englishName, 0)[0]
}
