<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import SectionCard from '../../shared/ui/SectionCard.vue'
import { trackExportCard } from '../../shared/analytics/trackPreference'

const currentName = useCurrentName()

const templates = [
  { id: 'ink', label: 'Ink' },
  { id: 'night', label: 'Night' },
  { id: 'vermilion', label: 'Vermilion' },
  { id: 'paper', label: 'Paper' },
] as const

const fields = reactive({
  chineseName: true,
  pinyin: true,
  englishName: true,
  meaning: true,
  title: true,
  company: false,
  email: false,
  phone: false,
  website: false,
})

const contact = reactive({
  title: 'Student',
  company: '',
  email: '',
  phone: '',
  website: '',
})

const templateId = ref<(typeof templates)[number]['id']>('ink')
const status = ref('')
const preview = ref<HTMLElement | null>(null)

const palette = computed(() => {
  switch (templateId.value) {
    case 'night':
      return { bg: '#1c1917', fg: '#fafaf9', muted: '#d6d3d1', accent: '#fbbf24' }
    case 'vermilion':
      return { bg: '#7f1d1d', fg: '#fff7ed', muted: '#fed7aa', accent: '#fdba74' }
    case 'paper':
      return { bg: '#fffbeb', fg: '#1c1917', muted: '#57534e', accent: '#b45309' }
    default:
      return { bg: '#fafaf9', fg: '#1c1917', muted: '#57534e', accent: '#9f1239' }
  }
})

const lines = computed(() => {
  const name = currentName.value
  if (!name) return []
  const rows: string[] = []
  if (fields.chineseName) rows.push(name.characters)
  if (fields.pinyin) rows.push(name.pinyin)
  if (fields.englishName && name.englishName) rows.push(name.englishName)
  if (fields.meaning) rows.push(name.meaning)
  if (fields.title && contact.title) rows.push(contact.title)
  if (fields.company && contact.company) rows.push(contact.company)
  if (fields.email && contact.email) rows.push(contact.email)
  if (fields.phone && contact.phone) rows.push(contact.phone)
  if (fields.website && contact.website) rows.push(contact.website)
  return rows
})

async function renderCanvas(): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  const width = 1050
  const height = 600
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available')
  const colors = palette.value
  ctx.fillStyle = colors.bg
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = colors.accent
  ctx.fillRect(0, 0, 18, height)

  const name = currentName.value
  let y = 150
  if (fields.chineseName && name) {
    ctx.fillStyle = colors.fg
    ctx.font = '96px "Songti SC", "Noto Serif SC", serif'
    ctx.fillText(name.characters, 70, y)
    y += 70
  }
  ctx.font = '32px "Segoe UI", sans-serif'
  for (const line of lines.value) {
    if (fields.chineseName && name && line === name.characters) continue
    ctx.fillStyle = line === name?.pinyin ? colors.fg : colors.muted
    ctx.fillText(line, 70, y, 920)
    y += 46
  }
  return canvas
}

async function downloadPng(): Promise<void> {
  status.value = ''
  try {
    const canvas = await renderCanvas()
    const link = document.createElement('a')
    link.download = `${currentName.value?.characters || 'name'}-card.png`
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
    const canvas = await renderCanvas()
    const { jsPDF } = await import('jspdf')
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [525, 300] })
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 525, 300)
    pdf.save(`${currentName.value?.characters || 'name'}-card.pdf`)
    trackExportCard()
    status.value = 'PDF downloaded.'
  } catch {
    status.value = 'The PDF could not be created in this browser.'
  }
}
</script>

<template>
  <SectionCard
    title="Business card"
    summary="Choose a template, tick the fields to include, then download a PNG or PDF."
  >
    <div class="templates" role="radiogroup" aria-label="Card template">
      <button
        v-for="item in templates"
        :key="item.id"
        type="button"
        :class="{ active: templateId === item.id }"
        @click="templateId = item.id"
      >
        {{ item.label }}
      </button>
    </div>

    <fieldset>
      <legend>Fields on the card</legend>
      <label><input v-model="fields.chineseName" type="checkbox"> Chinese name</label>
      <label><input v-model="fields.pinyin" type="checkbox"> Pinyin</label>
      <label><input v-model="fields.englishName" type="checkbox"> English name</label>
      <label><input v-model="fields.meaning" type="checkbox"> Meaning</label>
      <label><input v-model="fields.title" type="checkbox"> Title</label>
      <label><input v-model="fields.company" type="checkbox"> Company</label>
      <label><input v-model="fields.email" type="checkbox"> Email</label>
      <label><input v-model="fields.phone" type="checkbox"> Phone</label>
      <label><input v-model="fields.website" type="checkbox"> Website</label>
    </fieldset>

    <div class="contacts">
      <label>Title <input v-model="contact.title" type="text"></label>
      <label>Company <input v-model="contact.company" type="text"></label>
      <label>Email <input v-model="contact.email" type="email" inputmode="email"></label>
      <label>Phone <input v-model="contact.phone" type="tel" inputmode="tel"></label>
      <label>Website <input v-model="contact.website" type="url" inputmode="url"></label>
    </div>

    <div
      ref="preview"
      class="preview"
      :style="{ background: palette.bg, color: palette.fg, borderColor: palette.accent }"
    >
      <p v-if="fields.chineseName && currentName" class="han">{{ currentName.characters }}</p>
      <p v-for="line in lines.filter((line) => line !== currentName?.characters)" :key="line" :style="{ color: palette.muted }">
        {{ line }}
      </p>
    </div>

    <div class="actions">
      <button type="button" class="primary" @click="downloadPng">Download PNG</button>
      <button type="button" @click="downloadPdf">Download PDF</button>
    </div>
    <p v-if="status" class="status" role="status">{{ status }}</p>
  </SectionCard>
</template>

<style scoped>
.templates, .actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}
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
.preview {
  min-height: 12rem;
  border-left: 8px solid;
  border-radius: 0.6rem;
  padding: 1.1rem 1rem;
  margin-bottom: 0.8rem;
}
.han {
  margin: 0 0 0.4rem;
  font-size: 2.4rem;
  font-family: "Songti SC", "Noto Serif SC", serif;
}
.preview p { margin: 0.2rem 0; }
.status { color: #57534e; }
@media (max-width: 40rem) {
  fieldset { grid-template-columns: 1fr; }
}
</style>
