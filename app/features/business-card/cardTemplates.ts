import type { CardPalette, PaletteId } from './cardModel'

export const CARD_PALETTES: CardPalette[] = [
  {
    id: 'ivory',
    label: 'Rice Paper Ivory',
    labelZh: '宣纸米白',
    bg: '#f4efe4',
    fg: '#2b2723',
    muted: '#6d655c',
    accent: '#8a4b32',
    frame: '#cbbba3',
    seal: '#b42318',
    sealFg: '#f7f1e6',
  },
  {
    id: 'celadon',
    label: 'Celadon Mist',
    labelZh: '青瓷灰绿',
    bg: '#e4ebe4',
    fg: '#24302a',
    muted: '#5b6b62',
    accent: '#3f6758',
    frame: '#b7c7bc',
    seal: '#b42318',
    sealFg: '#f4efe4',
  },
  {
    id: 'ink',
    label: 'Ink Charcoal',
    labelZh: '松烟墨色',
    bg: '#2a2926',
    fg: '#f3eee4',
    muted: '#c4bdb0',
    accent: '#d4b483',
    frame: '#5a564e',
    seal: '#c4332a',
    sealFg: '#f7f1e6',
  },
  {
    id: 'vermilion',
    label: 'Ivory + Vermilion',
    labelZh: '米白朱印',
    bg: '#f7f1e6',
    fg: '#2b2723',
    muted: '#6d655c',
    accent: '#b42318',
    frame: '#b42318',
    seal: '#b42318',
    sealFg: '#f7f1e6',
  },
]

export function paletteById(id: PaletteId): CardPalette {
  return CARD_PALETTES.find((item) => item.id === id) || CARD_PALETTES[0]
}
