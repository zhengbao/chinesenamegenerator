<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import SectionCard from '../../shared/ui/SectionCard.vue'
import { trackExportCard } from '../../shared/analytics/trackPreference'
import s2t from '../../shared/maps/s2t.json'
import { ensureCardFonts } from './cardFonts'
import {
  BUSINESS_CARD_PDF_PT,
  type CardCategory,
  type CardFormat,
  type PaletteId,
} from './cardModel'
import { paintPreview, renderNameCard, type CardRenderOptions } from './cardRender'
import { CARD_PALETTES, paletteById } from './cardTemplates'

const currentName = useCurrentName()
const tradMap = s2t as Record<string, string>

const fields = reactive({
  chineseName: true,
  pinyin: true,
  englishName: true,
  meaning: true,
  title: false,
  company: false,
  email: false,
  phone: false,
  website: false,
})

const contact = reactive({
  title: '',
  company: '',
  email: '',
  phone: '',
  website: '',
})

const category = ref<CardCategory>('business')
const format = ref<CardFormat>('business')
const paletteId = ref<PaletteId>('ivory')
const showSeal = ref(false)
const status = ref('')
const fontsReady = ref(false)
const preview = ref<HTMLCanvasElement | null>(null)
const thumbs = ref<Record<string, HTMLCanvasElement | null>>({})

const palette = computed(() => paletteById(paletteId.value))
const previewRatio = computed(() => {
  if (format.value === 'square') return '1 / 1'
  if (format.value === 'story') return '9 / 16'
  return '1050 / 600'
})

function currentOptions(): CardRenderOptions | null {
  const name = currentName.value
  if (!name) return null
  return {
    name,
    palette: palette.value,
    format: format.value,
    fields: { ...fields },
    contact: { ...contact },
    showSeal: showSeal.value,
    s2t: tradMap,
  }
}

function setThumbRef(id: string, el: Element | null): void {
  thumbs.value[id] = el as HTMLCanvasElement | null
}

async function redraw(): Promise<void> {
  if (!import.meta.client || !fontsReady.value) return
  const options = currentOptions()
  if (!options || !preview.value) return
  const canvas = renderNameCard(options)
  paintPreview(preview.value, canvas)

  for (const item of CARD_PALETTES) {
    const thumb = thumbs.value[item.id]
    if (!thumb) continue
    const source = renderNameCard({ ...options, palette: item })
    const ctx = thumb.getContext('2d')
    if (!ctx) continue
    thumb.width = 168
    thumb.height = Math.round(168 * (source.height / source.width))
    ctx.drawImage(source, 0, 0, thumb.width, thumb.height)
  }
}

function selectCategory(next: CardCategory): void {
  category.value = next
  status.value = ''
  if (next === 'business') {
    format.value = 'business'
    showSeal.value = false
  } else {
    if (format.value === 'business') format.value = 'square'
    showSeal.value = true
  }
}

function selectFormat(next: CardFormat): void {
  format.value = next
  status.value = ''
}

async function downloadPng(): Promise<void> {
  status.value = ''
  try {
    const options = currentOptions()
    if (!options) throw new Error('No name')
    await ensureCardFonts(`${options.name.characters}印之`)
    const canvas = renderNameCard(options)
    const suffix = format.value === 'business' ? 'card' : format.value === 'square' ? 'square' : 'story'
    const link = document.createElement('a')
    link.download = `${currentName.value?.characters || 'name'}-${suffix}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    trackExportCard()
    status.value = 'PNG downloaded.'
  } catch {
    status.value = 'The PNG could not be created in this browser.'
  }
}

async function downloadPdf(): Promise<void> {
  status.value = ''
  try {
    const options = currentOptions()
    if (!options) throw new Error('No name')
    await ensureCardFonts(`${options.name.characters}印之`)
    const canvas = renderNameCard({ ...options, format: 'business' })
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'pt',
      format: [BUSINESS_CARD_PDF_PT.width, BUSINESS_CARD_PDF_PT.height],
    })
    pdf.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      0,
      0,
      BUSINESS_CARD_PDF_PT.width,
      BUSINESS_CARD_PDF_PT.height,
    )
    pdf.save(`${currentName.value?.characters || 'name'}-card.pdf`)
    trackExportCard()
    status.value = 'PDF downloaded.'
  } catch {
    status.value = 'The PDF could not be created in this browser.'
  }
}

onMounted(async () => {
  const sample = `${currentName.value?.characters || '王明安'}印之`
  try {
    await ensureCardFonts(sample)
    fontsReady.value = true
    await nextTick()
    await redraw()
  } catch {
    status.value = 'Card fonts could not be loaded.'
  }
})

watch(
  [currentName, category, format, paletteId, showSeal, fields, contact, fontsReady],
  async () => {
    if (!fontsReady.value) return
    const sample = `${currentName.value?.characters || ''}印之`
    await ensureCardFonts(sample)
    await nextTick()
    await redraw()
  },
  { deep: true },
)
</script>

<template>
  <SectionCard
    title="Name cards"
    summary="Pick a business or share template, then download a free high-resolution PNG or PDF."
  >
    <div class="categories" role="tablist" aria-label="Card category">
      <button
        type="button"
        role="tab"
        :aria-selected="category === 'business'"
        :class="{ active: category === 'business' }"
        @click="selectCategory('business')"
      >
        Business Cards 商务名片
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="category === 'share'"
        :class="{ active: category === 'share' }"
        @click="selectCategory('share')"
      >
        Share Cards 国风分享卡
      </button>
    </div>

    <div v-if="category === 'share'" class="formats" role="radiogroup" aria-label="Share card format">
      <button type="button" :class="{ active: format === 'square' }" @click="selectFormat('square')">
        Square 1:1
      </button>
      <button type="button" :class="{ active: format === 'story' }" @click="selectFormat('story')">
        Vertical 9:16
      </button>
    </div>

    <div class="thumbs" role="radiogroup" aria-label="Card template">
      <button
        v-for="item in CARD_PALETTES"
        :key="item.id"
        type="button"
        class="thumb"
        :class="{ active: paletteId === item.id }"
        @click="paletteId = item.id; status = ''"
      >
        <canvas :ref="(el) => setThumbRef(item.id, el as Element | null)" />
        <span>{{ item.labelZh }}</span>
        <small>{{ item.label }}</small>
      </button>
    </div>

    <label class="seal-toggle">
      <input v-model="showSeal" type="checkbox">
      Red seal stamp 印章
    </label>

    <fieldset>
      <legend>Fields on the card</legend>
      <label><input v-model="fields.chineseName" type="checkbox"> Chinese name</label>
      <label><input v-model="fields.pinyin" type="checkbox"> Pinyin</label>
      <label><input v-model="fields.englishName" type="checkbox"> English name</label>
      <label><input v-model="fields.meaning" type="checkbox"> Character meanings</label>
      <label><input v-model="fields.title" type="checkbox"> Title</label>
      <label><input v-model="fields.company" type="checkbox"> Company</label>
      <label><input v-model="fields.email" type="checkbox"> Email</label>
      <label><input v-model="fields.phone" type="checkbox"> Phone</label>
      <label><input v-model="fields.website" type="checkbox"> Website</label>
    </fieldset>

    <div class="contacts">
      <label>Title <input v-model="contact.title" type="text" placeholder="Optional"></label>
      <label>Company <input v-model="contact.company" type="text"></label>
      <label>Email <input v-model="contact.email" type="email" inputmode="email"></label>
      <label>Phone <input v-model="contact.phone" type="tel" inputmode="tel"></label>
      <label>Website <input v-model="contact.website" type="url" inputmode="url"></label>
    </div>

    <div class="preview-wrap" :style="{ aspectRatio: previewRatio }">
      <canvas ref="preview" class="preview" />
      <p v-if="!currentName" class="empty">Choose or type a Chinese name to preview the card.</p>
    </div>

    <div class="actions">
      <button type="button" class="primary" :disabled="!currentName" @click="downloadPng">Download PNG</button>
      <button
        v-if="category === 'business'"
        type="button"
        :disabled="!currentName"
        @click="downloadPdf"
      >
        Download PDF
      </button>
    </div>
    <p v-if="status" class="status" role="status">{{ status }}</p>
  </SectionCard>
</template>

<style scoped>
.categories, .formats, .actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
.categories { margin-bottom: 0.7rem; }
.formats { margin-bottom: 0.7rem; }
button {
  min-height: 2.5rem;
  border-radius: 999px;
  border: 1px solid #d6d3d1;
  background: #fff;
  font: inherit;
  padding: 0 0.85rem;
  cursor: pointer;
}
button.active, button.primary {
  background: #1c1917;
  color: #fafaf9;
  border-color: #1c1917;
}
button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.thumbs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.55rem;
  margin: 0.4rem 0 0.8rem;
}
.thumb {
  display: grid;
  gap: 0.2rem;
  justify-items: center;
  min-height: auto;
  border-radius: 0.7rem;
  padding: 0.45rem 0.35rem 0.55rem;
  background: #fafaf9;
}
.thumb.active {
  background: #1c1917;
  color: #fafaf9;
}
.thumb canvas {
  width: 100%;
  height: auto;
  border-radius: 0.35rem;
  background: #fff;
  display: block;
}
.thumb span { font-size: 0.82rem; font-weight: 650; }
.thumb small { font-size: 0.72rem; opacity: 0.8; }
.seal-toggle {
  display: flex;
  gap: 0.4rem;
  align-items: center;
  margin-bottom: 0.7rem;
  font-size: 0.92rem;
}
fieldset {
  margin: 0.9rem 0;
  border: 1px solid #e7e5e4;
  border-radius: 0.7rem;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.35rem 0.7rem;
}
legend { padding: 0 0.3rem; font-weight: 650; }
.contacts {
  display: grid;
  gap: 0.5rem;
  margin-bottom: 0.9rem;
}
.contacts label, fieldset label {
  display: flex;
  gap: 0.4rem;
  align-items: center;
  font-size: 0.92rem;
}
.contacts input {
  flex: 1;
  min-height: 2.5rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.5rem;
  padding: 0.4rem 0.6rem;
  font: inherit;
}
.preview-wrap {
  position: relative;
  width: min(100%, 28rem);
  margin: 0 auto 0.8rem;
  background: #f6f3ee;
  border-radius: 0.6rem;
  overflow: hidden;
}
.preview {
  display: block;
  width: 100%;
  height: 100%;
}
.empty {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 1rem;
  color: #57534e;
  text-align: center;
}
.status { color: #57534e; }
@media (max-width: 40rem) {
  fieldset, .thumbs { grid-template-columns: 1fr 1fr; }
}
</style>
