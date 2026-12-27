<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import SectionCard from '../../shared/ui/SectionCard.vue'
import s2t from '../../shared/maps/s2t.json'
import { loadCharacterData } from './loadCharData'

const currentName = useCurrentName()
const characters = computed(() => [...(currentName.value?.characters || '')])
const activeStyle = ref('kai')
const missingStroke = ref<string[]>([])
const hosts = ref<HTMLElement[]>([])

const styles = [
  { id: 'kai', label: 'Regular 楷书', family: '"LXGW WenKai Lite", serif', note: 'LXGW WenKai Lite, a kai-style face.' },
  { id: 'brush', label: 'Brush regular', family: '"Ma Shan Zheng", serif', note: 'Ma Shan Zheng, a brush regular hand.' },
  { id: 'xing', label: 'Running 行书', family: '"Zhi Mang Xing", serif', note: 'Zhi Mang Xing, a running-script hand.' },
  { id: 'li', label: 'Clerical 隶书', family: '"TW-MOE-Li", serif', note: 'Ministry of Education clerical script, Taiwan.' },
  { id: 'zhuan', label: 'Seal 篆书', family: '"Shuowen Seal", serif', note: 'Shuowen seal script from the CNS11643 font.' },
  { id: 'cao', label: 'Cursive 草书', family: '"Liu Jian Mao Cao", serif', note: 'Liu Jian Mao Cao, a cursive hand.' },
]

const selected = computed(() => styles.find((style) => style.id === activeStyle.value) || styles[0])
const tradMap = s2t as Record<string, string>

function displayChar(character: string): { shown: string, note: string } {
  if (activeStyle.value !== 'li' && activeStyle.value !== 'zhuan') {
    return { shown: character, note: '' }
  }
  const traditional = tradMap[character]
  if (traditional && traditional !== character) {
    return {
      shown: traditional,
      note: `${character} is shown as ${traditional}, the traditional form used by this typeface.`,
    }
  }
  return { shown: character, note: '' }
}

const rendered = computed(() => characters.value.map((character) => ({
  character,
  ...displayChar(character),
})))

let writers: Array<{ animateCharacter: () => void }> = []

async function ensureFonts(): Promise<void> {
  if (!import.meta.client) return
  const id = 'calligraphy-fonts'
  if (!document.getElementById(id)) {
    const local = document.createElement('link')
    local.id = id
    local.rel = 'stylesheet'
    local.href = '/fonts/calligraphy/local.css'
    document.head.appendChild(local)
    const brush = document.createElement('link')
    brush.rel = 'stylesheet'
    brush.href = '/fonts/calligraphy/brush.css'
    document.head.appendChild(brush)
  }
}

async function drawStrokes(): Promise<void> {
  if (!import.meta.client || !characters.value.length) return
  writers = []
  missingStroke.value = []
  const HanziWriter = (await import('hanzi-writer')).default
  await nextTick()
  for (let i = 0; i < characters.value.length; i += 1) {
    const character = characters.value[i]
    const host = hosts.value[i]
    if (!host) continue
    host.innerHTML = ''
    const data = await loadCharacterData(character)
    if (!data) {
      missingStroke.value.push(character)
      continue
    }
    const writer = HanziWriter.create(host, character, {
      width: 120,
      height: 120,
      padding: 6,
      showOutline: true,
      strokeColor: '#1c1917',
      outlineColor: '#d6d3d1',
      charDataLoader: (_char, onComplete) => onComplete(data),
    })
    writers.push(writer)
  }
}

function replay(): void {
  writers.forEach((writer, index) => {
    window.setTimeout(() => writer.animateCharacter(), index * 700)
  })
}

onMounted(async () => {
  await ensureFonts()
  await drawStrokes()
  replay()
})

watch(characters, async () => {
  await drawStrokes()
  replay()
})
</script>

<template>
  <SectionCard
    title="Stroke order and calligraphy"
    summary="Watch each character written stroke by stroke, then compare several script styles."
  >
    <div class="toolbar">
      <button type="button" @click="replay">Replay stroke order</button>
    </div>
    <div class="strokes">
      <figure v-for="(character, index) in characters" :key="character + index">
        <div :ref="(el) => { if (el) hosts[index] = el as HTMLElement }" class="writer" />
        <figcaption>{{ character }}</figcaption>
      </figure>
    </div>
    <p v-if="missingStroke.length" class="fallback">
      Stroke-order data is not bundled for {{ missingStroke.join('、') }}.
      The character is still shown in the calligraphy styles below when a font contains it.
    </p>

    <div class="style-tabs" role="tablist" aria-label="Calligraphy styles">
      <button
        v-for="style in styles"
        :key="style.id"
        type="button"
        role="tab"
        :aria-selected="style.id === activeStyle"
        :class="{ active: style.id === activeStyle }"
        @click="activeStyle = style.id"
      >
        {{ style.label }}
      </button>
    </div>
    <p class="style-note">{{ selected.note }}</p>
    <div class="samples" :style="{ fontFamily: selected.family }">
      <div v-for="item in rendered" :key="item.character + item.shown" class="sample">
        <span>{{ item.shown }}</span>
        <small v-if="item.note">{{ item.note }}</small>
      </div>
    </div>
    <p class="license">
      Stroke data: Make Me a Hanzi, Arphic Public License. Animation: Hanzi Writer, MIT.
      Clerical script: 中華民國教育部, CC BY-ND 3.0 TW.
      Seal script: 數位發展部，CNS11643中文標準交換碼全字庫網站，https://www.cns11643.gov.tw.
      Other faces are under the SIL Open Font License.
    </p>
  </SectionCard>
</template>

<style scoped>
.toolbar { margin-bottom: 0.8rem; }
.toolbar button, .style-tabs button {
  min-height: 2.5rem;
  border-radius: 999px;
  border: 1px solid #d6d3d1;
  background: #fff;
  font: inherit;
  padding: 0 0.85rem;
  cursor: pointer;
}
.strokes, .samples {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
figure { margin: 0; text-align: center; }
.writer {
  width: 120px;
  height: 120px;
  background: #fafaf9;
  border: 1px solid #e7e5e4;
  border-radius: 0.6rem;
}
figcaption { margin-top: 0.25rem; }
.style-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 1rem;
}
.style-tabs button.active {
  background: #1c1917;
  color: #fafaf9;
  border-color: #1c1917;
}
.style-note, .fallback, .license {
  color: #57534e;
  font-size: 0.9rem;
}
.sample {
  min-width: 5.5rem;
  min-height: 5.5rem;
  display: grid;
  place-items: center;
  background: #fafaf9;
  border-radius: 0.6rem;
  padding: 0.4rem;
}
.sample span { font-size: 3rem; line-height: 1; }
.sample small {
  display: block;
  margin-top: 0.35rem;
  font-family: "Segoe UI", system-ui, sans-serif;
  font-size: 0.72rem;
  color: #57534e;
  text-align: center;
}
</style>
