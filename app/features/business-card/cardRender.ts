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
  const extras = contactLines(options)
  const meaningLines = fields.meaning ? [formatCharacterMeanings(name)] : []
  let block = 0
  if (fields.chineseName) block += 108
  if (fields.pinyin) block += 50
  if (fields.englishName && name.englishName) block += 44
  block += extras.length * 34
  if (meaningLines.length) block += 28 + meaningLines.length * 32
  let y = Math.max(150, Math.round((height - block) / 2) + 70)

  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'

  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `92px ${FONT_WENKAI}`
    ctx.fillText(name.characters, left, y, textWidth)
    y += 62
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.fg
    ctx.font = `32px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), left, y, textWidth)
    y += 48
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `28px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, left, y, textWidth)
    y += 42
  }

  ctx.font = `24px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  for (const line of extras) {
    ctx.fillText(line, left, y, textWidth)
    y += 34
  }

  if (fields.meaning) {
    ctx.font = `22px ${FONT_WENKAI}`
    ctx.fillStyle = palette.muted
    y += 18
    for (const line of wrapLines(ctx, formatCharacterMeanings(name), textWidth).slice(0, 3)) {
      ctx.fillText(line, left, y, textWidth)
      y += 30
    }
  }

  if (options.showSeal) {
    drawSeal(ctx, options, width - 214, Math.round((height - 132) / 2), 132)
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

  const extras = contactLines(options).slice(0, 3)
  let block = 0
  if (fields.chineseName) block += 250
  if (fields.pinyin) block += 56
  if (fields.englishName && name.englishName) block += 50
  if (options.showSeal) block += 188
  if (fields.meaning) block += 56
  block += extras.length * 34
  let y = Math.max(220, Math.round((height - block) / 2) + 150)

  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `176px ${shareBrushFamily(palette)}`
    ctx.fillText(name.characters, width / 2, y, width - 160)
    y += 86
    ctx.font = `42px ${FONT_WENKAI}`
    ctx.fillStyle = palette.fg
    ctx.fillText(name.characters, width / 2, y, width - 180)
    y += 68
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.muted
    ctx.font = `34px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), width / 2, y, width - 180)
    y += 56
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `30px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, width / 2, y, width - 180)
    y += 52
  }

  if (options.showSeal) {
    y += 12
    drawSeal(ctx, options, width / 2 - 74, y, 148)
    y += 188
  }

  if (fields.meaning) {
    ctx.font = `28px ${FONT_WENKAI}`
    ctx.fillStyle = palette.muted
    const lines = wrapLines(ctx, formatCharacterMeanings(name), width - 200)
    for (const line of lines.slice(0, 4)) {
      ctx.fillText(line, width / 2, y, width - 200)
      y += 40
    }
  }

  ctx.font = `22px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  for (const line of extras) {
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
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  let y = 250
  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `188px ${shareBrushFamily(palette)}`
    const step = chars.length >= 4 ? 200 : 230
    for (const character of chars) {
      ctx.fillText(character, width / 2, y)
      y += step
    }
  }

  if (options.showSeal) {
    y += 20
    drawSeal(ctx, options, width / 2 - 78, y, 156)
    y += 210
  } else {
    y += 40
  }

  ctx.textBaseline = 'alphabetic'
  ctx.strokeStyle = palette.frame
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(220, y)
  ctx.lineTo(width - 220, y)
  ctx.stroke()
  y += 78

  if (fields.chineseName) {
    ctx.fillStyle = palette.fg
    ctx.font = `56px ${FONT_WENKAI}`
    ctx.fillText(name.characters, width / 2, y, width - 200)
    y += 70
  }

  if (fields.pinyin) {
    ctx.fillStyle = palette.fg
    ctx.font = `36px ${FONT_LATIN_SERIF}`
    ctx.fillText(formatCardPinyin(name), width / 2, y, width - 200)
    y += 58
  }

  if (fields.englishName && name.englishName) {
    ctx.fillStyle = palette.muted
    ctx.font = `30px ${FONT_LATIN_SANS}`
    ctx.fillText(name.englishName, width / 2, y, width - 200)
    y += 64
  }

  if (fields.meaning) {
    ctx.fillStyle = palette.muted
    ctx.font = `28px ${FONT_WENKAI}`
    const parts = formatCharacterMeanings(name).split(' · ')
    for (const part of parts) {
      ctx.fillText(part, width / 2, y, width - 220)
      y += 46
    }
  }

  ctx.font = `24px ${FONT_LATIN_SANS}`
  ctx.fillStyle = palette.muted
  y += 20
  for (const line of contactLines(options)) {
    ctx.fillText(line, width / 2, y, width - 220)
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
