<script setup lang="ts">
import {
  generateEnglishCandidates,
  generateGuidedCandidates,
  rebaseCandidateSurname,
  type GeneratedCandidate,
  type GuidedOptions,
} from './generate'
import { explainPairing } from './pairing'
import { useCurrentName } from '../../shared/name/useCurrentName'
import { listTopSurnames } from '../../shared/surnames/lookup'
import SurnamePickerModal from '../../shared/surnames/SurnamePickerModal.vue'
import type { FiveElement, NameTrait } from '../../shared/name/types'
import { trackGeneratedName, trackSurnameSelection } from '../../shared/analytics/trackPreference'

type Mode = 'english' | 'guided'

const currentName = useCurrentName()
const mode = ref<Mode>('english')
const englishName = ref('')
const error = ref('')
const salt = ref(0)
const candidates = ref<GeneratedCandidate[]>([])
const pickerOpen = ref(false)
const surnames = listTopSurnames().slice(0, 12)

const length = ref<2 | 3>(3)
const gender = ref<GuidedOptions['gender']>('any')
const traits = ref<NameTrait[]>([])
const element = ref<FiveElement | 'any'>('any')
const style = ref<GuidedOptions['style']>('modern')
const keyword = ref('')
const preferredSurname = ref(currentName.value?.surname || 'auto')

const traitOptions: Array<{ id: NameTrait, label: string }> = [
  { id: 'calm', label: 'Calm 沉稳' },
  { id: 'lively', label: 'Lively 活泼' },
  { id: 'gentle', label: 'Gentle 温润' },
  { id: 'bold', label: 'Bold 果敢' },
  { id: 'wise', label: 'Wise 聪慧' },
  { id: 'creative', label: 'Creative 灵动' },
  { id: 'warm', label: 'Warm 阳光' },
  { id: 'independent', label: 'Independent 独立' },
]

const elementOptions: Array<{ id: FiveElement | 'any', label: string, cue: string }> = [
  { id: 'any', label: 'Any', cue: 'No Five-Element preference' },
  { id: 'water', label: 'Water 水', cue: 'flow, depth, adaptability' },
  { id: 'wood', label: 'Wood 木', cue: 'growth, kindness, flexibility' },
  { id: 'fire', label: 'Fire 火', cue: 'light, warmth, visibility' },
  { id: 'earth', label: 'Earth 土', cue: 'stability, trust, grounding' },
  { id: 'metal', label: 'Metal 金', cue: 'clarity, resolve, refinement' },
]

const activePairing = computed(() => {
  if (!currentName.value) return null
  return explainPairing(currentName.value, mode.value === 'guided' ? element.value : undefined)
})

function trackCurrentGeneration(candidate: GeneratedCandidate): void {
  if (mode.value === 'guided') {
    trackGeneratedName(candidate, {
      mode: 'guided_builder',
      style: style.value,
      element: element.value,
      personality: traits.value,
    })
    return
  }
  trackGeneratedName(candidate, { mode: 'english_name' })
}

function applyCandidates(next: GeneratedCandidate[]): void {
  candidates.value = next
  if (next[0]) {
    currentName.value = next[0]
    trackCurrentGeneration(next[0])
  }
}

function onGenerateEnglish(): void {
  const value = englishName.value.trim()
  if (!value) {
    error.value = 'Enter an English name first.'
    return
  }
  error.value = ''
  salt.value = 0
  applyCandidates(generateEnglishCandidates(value, 0))
}

function onGenerateMore(): void {
  salt.value += 1
  if (mode.value === 'english') {
    const value = englishName.value.trim()
    if (!value) {
      error.value = 'Enter an English name first.'
      return
    }
    applyCandidates(generateEnglishCandidates(value, salt.value, currentName.value?.surname))
    return
  }
  applyCandidates(generateGuidedCandidates(guidedOptions()))
}

function guidedOptions(): GuidedOptions {
  return {
    length: length.value,
    gender: gender.value,
    traits: traits.value,
    element: element.value,
    style: style.value,
    keyword: keyword.value,
    surname: preferredSurname.value,
    salt: salt.value,
  }
}

function onGenerateGuided(): void {
  error.value = ''
  salt.value = 0
  applyCandidates(generateGuidedCandidates(guidedOptions()))
}

function selectCandidate(candidate: GeneratedCandidate): void {
  currentName.value = candidate
  trackCurrentGeneration(candidate)
}

function toggleTrait(id: NameTrait): void {
  traits.value = traits.value.includes(id)
    ? traits.value.filter((item) => item !== id)
    : [...traits.value, id]
}

function pickSurname(character: string): void {
  preferredSurname.value = character
  pickerOpen.value = false
  trackSurnameSelection(character)
  if (currentName.value) {
    const given = currentName.value.givenName || '明安'
    const match = candidates.value.find((item) => item.givenName === given)
    if (match) {
      const rebased = rebaseCandidateSurname(match, character, mode.value === 'guided' ? element.value : undefined)
      currentName.value = rebased
    }
  }
}

watch(() => currentName.value?.surname, (surname) => {
  if (!surname || !candidates.value.length) return
  if (candidates.value.every((item) => item.surname === surname)) return
  candidates.value = candidates.value.map((item) =>
    rebaseCandidateSurname(item, surname, mode.value === 'guided' ? element.value : undefined),
  )
  if (preferredSurname.value !== 'auto') preferredSurname.value = surname
})
</script>

<template>
  <div class="generator">
    <div class="modes" role="tablist" aria-label="Name generation mode">
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'english'"
        :class="{ active: mode === 'english' }"
        @click="mode = 'english'"
      >
        From English Name
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="mode === 'guided'"
        :class="{ active: mode === 'guided' }"
        @click="mode = 'guided'"
      >
        Guided Builder
      </button>
    </div>

    <form v-if="mode === 'english'" class="stack" @submit.prevent="onGenerateEnglish">
      <label for="english-name">English name</label>
      <input
        id="english-name"
        v-model="englishName"
        name="englishName"
        type="text"
        autocomplete="name"
        enterkeyhint="go"
        placeholder="e.g. Alex Morgan"
      >
      <p class="hint">
        The first result stays tied to the English name. Generate more offers other given-name pairings.
        You can still change only the surname with the chips below.
      </p>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="submit">Generate</button>
        <button v-if="candidates.length" type="button" class="secondary" @click="onGenerateMore">
          Generate more
        </button>
      </div>
    </form>

    <form v-else class="stack" @submit.prevent="onGenerateGuided">
      <fieldset>
        <legend>Name length</legend>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: length === 3 }" @click="length = 3">3 characters</button>
          <button type="button" class="chip" :class="{ on: length === 2 }" @click="length = 2">2 characters</button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Gender feel</legend>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: gender === 'any' }" @click="gender = 'any'">Any / Neutral</button>
          <button type="button" class="chip" :class="{ on: gender === 'feminine' }" @click="gender = 'feminine'">Feminine</button>
          <button type="button" class="chip" :class="{ on: gender === 'masculine' }" @click="gender = 'masculine'">Masculine</button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Personality / vibe</legend>
        <div class="chips">
          <button
            v-for="item in traitOptions"
            :key="item.id"
            type="button"
            class="chip"
            :class="{ on: traits.includes(item.id) }"
            @click="toggleTrait(item.id)"
          >
            {{ item.label }}
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend>Five Elements 五行</legend>
        <div class="chips">
          <button
            v-for="item in elementOptions"
            :key="item.id"
            type="button"
            class="chip"
            :class="{ on: element === item.id }"
            :title="item.cue"
            @click="element = item.id"
          >
            {{ item.label }}
          </button>
        </div>
        <p class="hint">{{ elementOptions.find((item) => item.id === element)?.cue }}</p>
      </fieldset>

      <fieldset>
        <legend>Style</legend>
        <div class="chips">
          <button type="button" class="chip" :class="{ on: style === 'modern' }" @click="style = 'modern'">Modern 现代</button>
          <button type="button" class="chip" :class="{ on: style === 'classical' }" @click="style = 'classical'">Classical 古典</button>
          <button type="button" class="chip" :class="{ on: style === 'poetic' }" @click="style = 'poetic'">Poetic 诗意</button>
          <button type="button" class="chip" :class="{ on: style === 'easy' }" @click="style = 'easy'">Easy to Pronounce 易发音</button>
        </div>
      </fieldset>

      <label for="meaning-keyword">Meaning / vibe keyword</label>
      <input
        id="meaning-keyword"
        v-model="keyword"
        type="text"
        placeholder="e.g. ocean, peace, star, resilience"
      >

      <fieldset>
        <legend>Preferred surname</legend>
        <div class="chips">
          <button
            type="button"
            class="chip"
            :class="{ on: preferredSurname === 'auto' }"
            @click="preferredSurname = 'auto'"
          >
            Auto-pick
          </button>
          <button
            v-for="item in surnames"
            :key="item.character"
            type="button"
            class="chip han"
            :class="{ on: preferredSurname === item.character }"
            @click="preferredSurname = item.character; trackSurnameSelection(item.character)"
          >
            {{ item.character }}
          </button>
          <button type="button" class="chip more" @click="pickerOpen = true">More</button>
        </div>
      </fieldset>

      <div class="actions">
        <button type="submit">Generate</button>
        <button v-if="candidates.length" type="button" class="secondary" @click="onGenerateMore">
          Generate more
        </button>
      </div>
    </form>

    <SurnamePickerModal
      :open="pickerOpen"
      @close="pickerOpen = false"
      @pick="pickSurname"
    />

    <section v-if="candidates.length" class="candidates" aria-live="polite">
      <h2>Name candidates</h2>
      <p class="hint">Choose a candidate to make it the active name for every module below.</p>
      <ul>
        <li v-for="candidate in candidates" :key="candidate.characters">
          <button
            type="button"
            class="candidate"
            :class="{ on: currentName?.characters === candidate.characters }"
            @click="selectCandidate(candidate)"
          >
            <span class="hanzi">{{ candidate.characters }}</span>
            <span class="pinyin">{{ candidate.pinyin }}</span>
            <span class="tags">
              <span v-for="tag in candidate.tags" :key="tag">{{ tag }}</span>
            </span>
            <span class="why">{{ candidate.pairing.imagery }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="activePairing && currentName" class="pairing">
      <h2>Why these characters work together</h2>
      <p class="lead">{{ currentName.characters }} · {{ currentName.pinyin }}</p>
      <p>{{ activePairing.imagery }}</p>
      <p>{{ activePairing.tones }}</p>
      <p>{{ activePairing.elements }}</p>
      <p>{{ activePairing.vibe }}</p>
    </section>
  </div>
</template>

<style scoped>
.generator, .stack { display: flex; flex-direction: column; gap: 0.7rem; }
.modes { display: grid; grid-template-columns: 1fr 1fr; gap: 0.45rem; }
.modes button, .actions button, .chip, .candidate {
  font: inherit;
  cursor: pointer;
}
.modes button {
  min-height: 2.85rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.7rem;
  background: #fff;
  color: #1c1917;
  font-weight: 650;
}
.modes button.active { background: #1c1917; color: #fafaf9; border-color: #1c1917; }
label, legend { font-size: 0.875rem; font-weight: 600; }
fieldset { border: 0; margin: 0; padding: 0; }
input {
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  background: #fff;
  color: inherit;
  font: inherit;
  font-size: 1rem;
}
input:focus { outline: 2px solid #1c1917; outline-offset: 1px; }
.hint, .error { margin: 0; font-size: 0.875rem; }
.hint { color: #57534e; }
.error { color: #9f1239; }
.actions { display: flex; flex-wrap: wrap; gap: 0.5rem; }
.actions button {
  min-height: 3rem;
  border: 0;
  border-radius: 0.6rem;
  background: #1c1917;
  color: #fafaf9;
  font-weight: 600;
  padding: 0 1rem;
}
.actions .secondary { background: #fff; color: #1c1917; border: 1px solid #d6d3d1; }
.chips { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.chip {
  min-height: 2.6rem;
  border: 1px solid #d6d3d1;
  border-radius: 999px;
  background: #fff;
  color: #1c1917;
  padding: 0 0.8rem;
}
.chip.on { background: #1c1917; color: #fafaf9; border-color: #1c1917; }
.chip.han { font-size: 1.05rem; min-width: 2.6rem; }
.chip.more { font-weight: 650; }
.candidates h2, .pairing h2 {
  margin: 0.4rem 0 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.2rem;
}
.candidates ul { list-style: none; margin: 0.6rem 0 0; padding: 0; display: grid; gap: 0.55rem; }
.candidate {
  width: 100%;
  text-align: left;
  border: 1px solid #e7e5e4;
  border-radius: 0.85rem;
  background: #fafaf9;
  padding: 0.8rem 0.9rem;
  display: grid;
  gap: 0.25rem;
}
.candidate.on { border-color: #1c1917; background: #fff; }
.hanzi { font-size: 1.55rem; font-family: "Songti SC", "Noto Serif SC", serif; }
.pinyin, .why { color: #44403c; font-size: 0.92rem; }
.tags { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.tags span {
  border: 1px solid #d6d3d1;
  border-radius: 999px;
  padding: 0.1rem 0.5rem;
  font-size: 0.78rem;
  color: #57534e;
}
.pairing {
  border-top: 1px solid #e7e5e4;
  padding-top: 0.8rem;
  display: grid;
  gap: 0.45rem;
}
.pairing p { margin: 0; }
.lead { font-weight: 650; }
</style>
