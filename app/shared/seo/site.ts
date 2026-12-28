export const SITE_URL = 'https://chinesenamegenerator.app'
export const SITE_NAME = 'Chinese Name Generator'
export const OG_IMAGE_PATH = '/og-image.png'
export const OG_IMAGE_URL = `${SITE_URL}${OG_IMAGE_PATH}`

export const HOME_TITLE = 'Chinese Name Generator & Name Checker — Authentic Meanings, Pinyin & Surnames'
export const HOME_DESCRIPTION = 'Generate a Chinese name from an English name or a guided builder, then run Name Checkup for sensitive wording and English pronunciation traps. Surname pages use official MPS 2020 ranks and 2021 leading-province data.'

export function absoluteUrl(path: string): string {
  if (path.startsWith('http')) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}
