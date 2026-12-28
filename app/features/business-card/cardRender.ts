import type { ChineseName } from '../../shared/name/types'
import {
  FONT_BRUSH,
  FONT_LATIN_SANS,
  FONT_LATIN_SERIF,
  FONT_RUNNING,
  FONT_SEAL,
  FONT_WENKAI,
  sealFontHasGlyph,
} from './cardFonts'
import {
  formatCardPinyin,
  formatCharacterMeanings,
  formatSize,
  sealGrid,
  toSealGlyph,
  type CardFormat,
  type CardPalette,
} from './cardModel'

export interface CardContact {
  title: string
  company: string
  email: string
  phone: string
  website: string
}

export interface CardFields {
  chineseName: boolean
  pinyin: boolean
  englishName: boolean
  meaning: boolean
  title: boolean
  company: boolean
  email: boolean
  phone: boolean
  website: boolean
}

export interface CardRenderOptions {
  name: ChineseName
  palette: CardPalette
  format: CardFormat
  fields: CardFields
  contact: CardContact
  showSeal: boolean
  s2t: Record<string, string>
}

interface ResolvedGlyph {
  character: string
  family: string
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  if (!text) return []
  const words = text.split(/\s+/)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (ctx.measureText(next).width <= maxWidth) {
      current = next
    } else {
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function resolveSealGlyph(character: string, s2t: Record<string, string>): ResolvedGlyph {
  const traditional = toSealGlyph(character, s2t)
  if (sealFontHasGlyph(traditional)) return { character: traditional, family: FONT_SEAL }
  if (traditional !== character && sealFontHasGlyph(character)) {
    return { character, family: FONT_SEAL }
  }
  return { character, family: FONT_WENKAI }
}

function drawFrame(ctx: CanvasRenderingContext2D, width: number, height: number, palette: CardPalette, inset: number): void {
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = palette.id === 'vermilion' ? 3 : 2
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2)
  ctx.lineWidth = 1
  ctx.strokeRect(inset + 8, inset + 8, width - (inset + 8) * 2, height - (inset + 8) * 2)
}

function drawSeal(
  ctx: CanvasRenderingContext2D,
  options: CardRenderOptions,
  x: number,
  y: number,
  size: number,
): void {
  const grid = sealGrid(options.name.surname, options.name.givenName)
  const cols = [grid.right, grid.left]
  ctx.save()
  ctx.fillStyle = options.palette.seal
  ctx.fillRect(x, y, size, size)
  ctx.strokeStyle = options.palette.seal
  ctx.lineWidth = 2
  ctx.strokeRect(x + 3, y + 3, size - 6, size - 6)

  const rows = Math.max(grid.right.length, grid.left.length, 1)
  const colCount = grid.left.length ? 2 : 1
  const cellW = size / colCount
  const cellH = size / rows
  const fontSize = Math.floor(Math.min(cellW, cellH) * 0.62)

  cols.forEach((column, colIndex) => {
    const drawCol = colCount === 2 ? 1 - colIndex : 0
    column.forEach((raw, rowIndex) => {
      if (!raw) return
      const glyph = resolveSealGlyph(raw, options.s2t)
      ctx.fillStyle = options.palette.sealFg
      ctx.font = `${fontSize}px ${glyph.family}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(
        glyph.character,
        x + drawCol * cellW + cellW / 2,
        y + rowIndex * cellH + cellH / 2 + fontSize * 0.04,
      )
    })
  })
  ctx.restore()
}

function contactLines(options: CardRenderOptions): string[] {
  const rows: string[] = []
  if (options.fields.title && options.contact.title.trim()) rows.push(options.contact.title.trim())
  if (options.fields.company && options.contact.company.trim()) rows.push(options.contact.company.trim())
  if (options.fields.email && options.contact.email.trim()) rows.push(options.contact.email.trim())
  if (options.fields.phone && options.contact.phone.trim()) rows.push(options.contact.phone.trim())
  if (options.fields.website && options.contact.website.trim()) rows.push(options.contact.website.trim())
  return rows
}

function drawBusinessCard(ctx: CanvasRenderingContext2D, options: CardRenderOptions, width: number, height: number): void {
  const { palette, name, fields } = options
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, width, height)
  drawFrame(ctx, width, height, palette, 22)

  const left = 72
  const textWidth = options.showSeal ? 700 : 880
  let y = 168

  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `92px ${FONT_WENKAI}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(name.characters, left, y, textWidth)
    y += 58
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.fg
    ctx.font = `32px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), left, y, textWidth)
    y += 46
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `28px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, left, y, textWidth)
    y += 42
  }

  ctx.font = `24px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  for (const line of contactLines(options)) {
    ctx.fillText(line, left, y, textWidth)
    y += 34
  }

  if (fields.meaning) {
    const meanings = formatCharacterMeanings(name)
    ctx.font = `22px ${FONT_WENKAI}`
    ctx.fillStyle = palette.muted
    const meaningLines = wrapLines(ctx, meanings, textWidth)
    let meaningY = Math.max(y + 18, height - 78 - (meaningLines.length - 1) * 30)
    for (const line of meaningLines.slice(0, 3)) {
      ctx.fillText(line, left, meaningY, textWidth)
      meaningY += 30
    }
  }

  if (options.showSeal) {
    drawSeal(ctx, options, width - 214, 214, 132)
  }
}

function shareBrushFamily(palette: CardPalette): string {
  return palette.id === 'ink' ? FONT_RUNNING : FONT_BRUSH
}

function drawSquareCard(ctx: CanvasRenderingContext2D, options: CardRenderOptions, width: number, height: number): void {
  const { palette, name, fields } = options
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, width, height)
  drawFrame(ctx, width, height, palette, 36)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  let y = 250

  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `168px ${shareBrushFamily(palette)}`
    ctx.fillText(name.characters, width / 2, y, width - 160)
    y += 78
    ctx.font = `40px ${FONT_WENKAI}`
    ctx.fillStyle = palette.fg
    ctx.fillText(name.characters, width / 2, y, width - 180)
    y += 64
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.muted
    ctx.font = `34px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), width / 2, y, width - 180)
    y += 52
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `30px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, width / 2, y, width - 180)
    y += 50
  }

  if (options.showSeal) {
    drawSeal(ctx, options, width / 2 - 70, y + 8, 140)
    y += 180
  }

  if (fields.meaning) {
    ctx.font = `26px ${FONT_WENKAI}`
    ctx.fillStyle = palette.muted
    const lines = wrapLines(ctx, formatCharacterMeanings(name), width - 200)
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, width / 2, y, width - 200)
      y += 38
    }
  }

  ctx.font = `22px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  for (const line of contactLines(options).slice(0, 3)) {
    ctx.fillText(line, width / 2, y, width - 200)
    y += 32
  }
}

function drawStoryCard(ctx: CanvasRenderingContext2D, options: CardRenderOptions, width: number, height: number): void {
  const { palette, name, fields } = options
  ctx.fillStyle = palette.bg
  ctx.fillRect(0, 0, width, height)
  drawFrame(ctx, width, height, palette, 40)

  const chars = [...name.characters]
  const brushX = width * 0.62
  let brushY = 280
  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `168px ${shareBrushFamily(palette)}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const step = Math.min(200, Math.floor(980 / Math.max(chars.length, 1)))
    for (const character of chars) {
      ctx.fillText(character, brushX, brushY)
      brushY += step
    }
  }

  if (options.showSeal) {
    drawSeal(ctx, options, brushX - 70, Math.min(brushY + 24, 1280), 140)
  }

  const left = 120
  let y = 320
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  if (fields.chineseName) {
    ctx.fillStyle = palette.muted
    ctx.font = `28px ${FONT_LATIN_SANS}`
    ctx.fillText('Chinese name', left, y)
    y += 58
    ctx.fillStyle = palette.fg
    ctx.font = `52px ${FONT_WENKAI}`
    ctx.fillText(name.characters, left, y, 420)
    y += 70
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.fg
    ctx.font = `32px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), left, y, 420)
    y += 54
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `28px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, left, y, 420)
    y += 70
  }

  if (fields.meaning) {
    ctx.fillStyle = palette.muted
    ctx.font = `26px ${FONT_WENKAI}`
    const meaning = formatCharacterMeanings(name)
    const parts = meaning.split(' · ')
    for (const part of parts) {
      const lines = wrapLines(ctx, part, 420)
      for (const line of lines) {
        ctx.fillText(line, left, y, 420)
        y += 40
      }
      y += 8
    }
  }

  ctx.font = `24px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  y = Math.max(y + 24, 1480)
  for (const line of contactLines(options)) {
    ctx.fillText(line, left, y, 420)
    y += 36
  }
}

export function renderNameCard(options: CardRenderOptions): HTMLCanvasElement {
  const { width, height } = formatSize(options.format)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')

  if (options.format === 'square') drawSquareCard(ctx, options, width, height)
  else if (options.format === 'story') drawStoryCard(ctx, options, width, height)
  else drawBusinessCard(ctx, options, width, height)

  return canvas
}

export function paintPreview(target: HTMLCanvasElement, source: HTMLCanvasElement): void {
  target.width = source.width
  target.height = source.height
  const ctx = target.getContext('2d')
  if (!ctx) return
  ctx.drawImage(source, 0, 0)
}
