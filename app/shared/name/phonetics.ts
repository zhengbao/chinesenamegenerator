const TONE_MARKS: Array<[RegExp, 1 | 2 | 3 | 4]> = [
  [/[āēīōūǖĀĒĪŌŪǕ]/, 1],
  [/[áéíóúǘÁÉÍÓÚǗ]/, 2],
  [/[ǎěǐǒǔǚǍĚǏǑǓǙ]/, 3],
  [/[àèìòùǜÀÈÌÒÙǛ]/, 4],
]

/** Mandarin tone from a tone-marked pinyin syllable. 5 means a neutral tone. */
export function toneFromPinyin(pinyin: string): 1 | 2 | 3 | 4 | 5 {
  const syllable = pinyin.trim()
  if (!syllable) return 5
  for (const [pattern, tone] of TONE_MARKS) {
    if (pattern.test(syllable)) return tone
  }
  return 5
}

/** True when the syllable avoids retroflex initials and ü, which many English speakers find hard. */
export function isEasyPronunciation(pinyin: string): boolean {
  const plain = pinyin
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ü/g, 'v')
  if (!plain) return false
  if (plain.includes('v') || plain.includes('ü')) return false
  return !/^(zh|ch|sh|r)/.test(plain)
}

export function stripPinyinTone(pinyin: string): string {
  return pinyin
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}
