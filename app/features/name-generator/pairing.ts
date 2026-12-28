import type { ChineseName, FiveElement, GivenCharacter } from '../../shared/name/types'
import { lookupGivenCharacter } from '../../shared/name/lexicon'
import { lookupSurname } from '../../shared/surnames/lookup'
import { SURNAME_PINYIN } from '../../shared/name/lexicon'
import { toneFromPinyin } from '../../shared/name/phonetics'

export interface PairingExplanation {
  summary: string
  imagery: string
  tones: string
  elements: string
  vibe: string
}

const ELEMENT_CYCLE: Record<FiveElement, FiveElement> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
}

const ELEMENT_LABEL: Record<FiveElement, string> = {
  wood: 'Wood 木',
  fire: 'Fire 火',
  earth: 'Earth 土',
  metal: 'Metal 金',
  water: 'Water 水',
}

function toneWord(tone: number): string {
  if (tone === 1) return 'level'
  if (tone === 2) return 'rising'
  if (tone === 3) return 'dipping'
  if (tone === 4) return 'falling'
  return 'neutral'
}

function surnameTone(surname: string): number {
  const record = lookupSurname(surname)
  const pinyin = record?.pinyin || SURNAME_PINYIN[surname] || ''
  return toneFromPinyin(pinyin)
}

function givenMeta(givenName: string): GivenCharacter[] {
  return [...givenName]
    .map((character) => lookupGivenCharacter(character))
    .filter((item): item is GivenCharacter => Boolean(item))
}

function imagerySentence(given: GivenCharacter[]): string {
  if (!given.length) {
    return 'This given name is not in the curated pairing list, so the site does not invent a combined image.'
  }
  if (given.length === 1) {
    const only = given[0]
    return `${only.character} (${only.pinyin}) carries the image of ${only.meaning}. On its own it reads as a short, complete given name.`
  }
  const [first, second] = given
  const shared = first.keywords.filter((keyword) => second.keywords.includes(keyword))
  if (shared.length) {
    return `${first.character} (${first.meaning}) and ${second.character} (${second.meaning}) share the image of ${shared.join(' and ')}, so the pair feels like one picture rather than two unrelated dictionary words.`
  }
  return `${first.character} suggests ${first.meaning}, and ${second.character} suggests ${second.meaning}. Together they read as “${first.meaning}, then ${second.meaning}”: a native speaker hears a composed given name, not a slogan.`
}

function toneSentence(name: ChineseName, given: GivenCharacter[]): string {
  const tones = [surnameTone(name.surname), ...given.map((item) => item.tone)]
  const pattern = tones.join('-')
  const words = tones.map(toneWord).join(', ')
  const unique = new Set(tones.filter((tone) => tone !== 5))
  if (unique.size <= 1 && tones.length >= 2) {
    return `Tone pattern ${pattern} (${words}). Every syllable sits on the same tone, so the name can sound flat when spoken aloud.`
  }
  return `Tone pattern ${pattern} (${words}). The rise and fall keeps the full name easy to say and easier to remember.`
}

function elementSentence(given: GivenCharacter[], preferred?: FiveElement | 'any'): string {
  if (!given.length) return 'Five-Element notes need curated characters, which this name does not fully have.'
  const elements = given.map((item) => item.element)
  const labels = given.map((item) => `${item.character} is ${ELEMENT_LABEL[item.element]}`)
  let harmony = labels.join('; ') + '.'
  if (given.length === 2) {
    const [a, b] = given
    if (a.element === b.element) {
      harmony += ` Both given-name characters sit in ${ELEMENT_LABEL[a.element]}, a steady, matching pair.`
    } else if (ELEMENT_CYCLE[a.element] === b.element) {
      harmony += ` ${ELEMENT_LABEL[a.element]} feeds ${ELEMENT_LABEL[b.element]} in the usual generating cycle, a harmonious pairing.`
    } else if (ELEMENT_CYCLE[b.element] === a.element) {
      harmony += ` ${ELEMENT_LABEL[b.element]} feeds ${ELEMENT_LABEL[a.element]}, so the second character supports the first.`
    } else {
      harmony += ' The two elements are different without clashing; the pair still reads as a normal modern name.'
    }
  }
  if (preferred && preferred !== 'any') {
    const hits = elements.filter((element) => element === preferred).length
    if (hits) {
      harmony += ` You asked for ${ELEMENT_LABEL[preferred]}, and ${hits === elements.length ? 'both given-name characters' : 'one given-name character'} match that preference.`
    } else {
      harmony += ` You asked for ${ELEMENT_LABEL[preferred]}; this candidate leans on neighboring imagery instead.`
    }
  }
  return harmony
}

function vibeSentence(given: GivenCharacter[]): string {
  if (!given.length) return 'Without curated metadata, the site only reports the stored glosses.'
  const traits = [...new Set(given.flatMap((item) => item.traits))].slice(0, 4)
  const styles = [...new Set(given.map((item) => item.style))]
  const genders = [...new Set(given.map((item) => item.gender))]
  const genderNote = genders.length === 1
    ? genders[0] === 'neutral'
      ? 'The given name feels gender-neutral.'
      : `The given name leans ${genders[0]}.`
    : 'The given name mixes gendered and neutral characters, so it can suit more than one presentation.'
  const styleNote = styles.includes('poetic')
    ? 'The overall style is poetic.'
    : styles.includes('classical')
      ? 'The overall style is classical.'
      : styles.includes('modern')
        ? 'The overall style is modern.'
        : 'The overall style is a familiar contemporary mix.'
  return `${genderNote} ${styleNote} Native speakers are likely to hear ${traits.join(', ') || 'a balanced'} temperament in the pair.`
}

export function explainPairing(
  name: ChineseName,
  preferredElement?: FiveElement | 'any',
): PairingExplanation {
  const given = givenMeta(name.givenName)
  const imagery = imagerySentence(given)
  const tones = toneSentence(name, given)
  const elements = elementSentence(given, preferredElement)
  const vibe = vibeSentence(given)
  const summary = given.length
    ? `${name.characters} pairs ${name.surname} with ${name.givenName}. ${imagery}`
    : `${name.characters}: ${name.meaning}`
  return { summary, imagery, tones, elements, vibe }
}

export function pairingTags(name: ChineseName): string[] {
  const given = givenMeta(name.givenName)
  const tags: string[] = []
  const styles = [...new Set(given.map((item) => item.style).filter((style) => style !== 'neutral'))]
  if (styles[0]) tags.push(styles[0])
  const elements = [...new Set(given.map((item) => item.element))]
  if (elements.length) tags.push(elements.map((element) => ELEMENT_LABEL[element]).join(' · '))
  const tones = [surnameTone(name.surname), ...given.map((item) => item.tone)]
  if (tones.length) tags.push(`tones ${tones.join('-')}`)
  return tags
}
