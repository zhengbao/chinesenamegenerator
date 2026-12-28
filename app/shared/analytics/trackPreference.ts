import { lookupSurname } from '../surnames/lookup'
import { surnameSlug } from '../surnames/slugs'
import type { ChineseName } from '../name/types'

export type PreferenceCategory =
  | 'surname'
  | 'given_name'
  | 'full_name'
  | 'style'
  | 'element'
  | 'personality'
  | 'mode'
  | 'feature'
  | 'checkup_verdict'

export interface PreferenceEvent {
  category: PreferenceCategory
  key: string
  meta?: Record<string, string>
}

const MAX_EVENTS = 12
const REFRESH_STATE = 'popular-rankings-refresh'

export function useRankingsRefresh() {
  return useState(REFRESH_STATE, () => 0)
}

function bumpRankingsRefresh(): void {
  if (!import.meta.client) return
  const tick = useRankingsRefresh()
  tick.value += 1
}

function postEvents(events: PreferenceEvent[]): void {
  if (!import.meta.client || !events.length) return
  void fetch('/api/stats/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ events }),
    keepalive: true,
  })
    .then((response) => {
      if (response.ok) bumpRankingsRefresh()
    })
    .catch(() => {})
}

/** Fire-and-forget preference ping. Never throws and never blocks the UI. */
export function trackPreference(events: PreferenceEvent[]): void {
  try {
    const clean = events
      .map((event) => ({
        category: event.category,
        key: event.key.trim(),
        meta: event.meta,
      }))
      .filter((event) => event.key.length >= 1 && event.key.length <= 32)

    for (let index = 0; index < clean.length; index += MAX_EVENTS) {
      postEvents(clean.slice(index, index + MAX_EVENTS))
    }
  } catch {
    // Tracking must stay silent.
  }
}

export function surnamePreferenceMeta(character: string): Record<string, string> | undefined {
  const record = lookupSurname(character)
  const slug = surnameSlug(character)
  const meta: Record<string, string> = {}
  if (record?.pinyin) meta.pinyin = record.pinyin
  if (slug) meta.slug = slug
  return Object.keys(meta).length ? meta : undefined
}

function givenNamePinyin(name: ChineseName): string {
  return name.charactersDetail
    .slice([...name.surname].length)
    .map((item) => item.pinyin)
    .filter(Boolean)
    .join(' ')
}

export function trackSurnameSelection(character: string): void {
  const key = character.trim()
  if (!key) return
  trackPreference([{ category: 'surname', key, meta: surnamePreferenceMeta(key) }])
}

export function trackGeneratedName(
  name: ChineseName,
  options: {
    mode: 'english_name' | 'guided_builder'
    style?: string
    element?: string
    personality?: string[]
  },
): void {
  const events: PreferenceEvent[] = [
    { category: 'mode', key: options.mode },
    { category: 'surname', key: name.surname, meta: surnamePreferenceMeta(name.surname) },
    {
      category: 'given_name',
      key: name.givenName,
      meta: givenNamePinyin(name) ? { pinyin: givenNamePinyin(name) } : undefined,
    },
    {
      category: 'full_name',
      key: name.characters,
      meta: name.pinyin ? { pinyin: name.pinyin } : undefined,
    },
  ]

  if (options.style) events.push({ category: 'style', key: options.style })
  if (options.element && options.element !== 'any') {
    events.push({ category: 'element', key: options.element })
  }
  for (const trait of options.personality ?? []) {
    if (trait) events.push({ category: 'personality', key: trait })
  }

  trackPreference(events)
}

export function trackNameCheckup(overall: 'pass' | 'caution' | 'avoid'): void {
  const verdict = overall === 'pass' ? 'safe' : overall
  trackPreference([
    { category: 'feature', key: 'name_checkup' },
    { category: 'checkup_verdict', key: verdict },
  ])
}

export function trackExportCard(): void {
  trackPreference([{ category: 'feature', key: 'export_card' }])
}
