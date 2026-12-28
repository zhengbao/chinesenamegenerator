const STYLESHEET_IDS = {
  local: 'name-card-fonts-local',
  brush: 'name-card-fonts-brush',
} as const

export const FONT_WENKAI = '"LXGW WenKai Lite"'
export const FONT_BRUSH = '"Ma Shan Zheng"'
export const FONT_RUNNING = '"Zhi Mang Xing"'
export const FONT_SEAL = '"Shuowen Seal"'
export const FONT_LATIN_SERIF = 'Georgia, "Iowan Old Style", Palatino, serif'
export const FONT_LATIN_SANS = '"Segoe UI", "Helvetica Neue", sans-serif'

function ensureStylesheet(id: string, href: string): Promise<void> {
  const existing = document.getElementById(id) as HTMLLinkElement | null
  if (existing) {
    if (existing.sheet) return Promise.resolve()
    return new Promise((resolve, reject) => {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error(`Could not load ${href}`)), { once: true })
    })
  }
  return new Promise((resolve, reject) => {
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = href
    link.addEventListener('load', () => resolve(), { once: true })
    link.addEventListener('error', () => reject(new Error(`Could not load ${href}`)), { once: true })
    document.head.appendChild(link)
  })
}

async function loadFace(font: string, text: string): Promise<void> {
  try {
    await document.fonts.load(font, text)
  } catch {
    // Keep going so a missing subset does not block the rest of the card.
  }
}

/** Load bundled CJK faces and wait until they can paint the given text. */
export async function ensureCardFonts(text: string): Promise<void> {
  if (!import.meta.client) return
  await Promise.all([
    ensureStylesheet(STYLESHEET_IDS.local, '/fonts/calligraphy/local.css'),
    ensureStylesheet(STYLESHEET_IDS.brush, '/fonts/calligraphy/brush.css'),
  ])
  const sample = `${text}印之ABCDabcdWángMíng'ān0123456789`
  await Promise.all([
    loadFace(`96px ${FONT_WENKAI}`, sample),
    loadFace(`120px ${FONT_BRUSH}`, sample),
    loadFace(`120px ${FONT_RUNNING}`, sample),
    loadFace(`72px ${FONT_SEAL}`, sample),
    loadFace(`32px ${FONT_LATIN_SERIF}`, sample),
    loadFace(`28px ${FONT_LATIN_SANS}`, sample),
  ])
  await document.fonts.ready
}

function drawGlyph(font: string, character: string): Uint8ClampedArray {
  const canvas = document.createElement('canvas')
  canvas.width = 72
  canvas.height = 72
  const ctx = canvas.getContext('2d')
  if (!ctx) return new Uint8ClampedArray()
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 72, 72)
  ctx.fillStyle = '#fff'
  ctx.font = font
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(character, 36, 38)
  return ctx.getImageData(0, 0, 72, 72).data
}

function buffersDiffer(a: Uint8ClampedArray, b: Uint8ClampedArray): boolean {
  if (a.length !== b.length || !a.length) return true
  let diff = 0
  for (let i = 0; i < a.length; i += 16) {
    if (a[i] !== b[i]) diff += 1
  }
  return diff > 8
}

/** True when the seal face actually contains the character instead of falling back. */
export function sealFontHasGlyph(character: string): boolean {
  const seal = drawGlyph(`56px ${FONT_SEAL}`, character)
  const fallback = drawGlyph('56px sans-serif', character)
  return buffersDiffer(seal, fallback)
}
