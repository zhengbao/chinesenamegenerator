<script setup lang="ts">
import { nameFromCharacters } from './manualName'
import { listTopSurnames } from '../surnames/lookup'
import SurnamePickerModal from '../surnames/SurnamePickerModal.vue'
import { useCurrentName } from './useCurrentName'
import { moduleEnabled } from '../modules/flags'
import { trackSurnameSelection } from '../analytics/trackPreference'

const currentName = useCurrentName()
const typed = ref('')
const error = ref('')
const surnames = listTopSurnames().slice(0, 24)
const pickerOpen = ref(false)
const generatorOn = moduleEnabled('name-generator')

function applyTyped(): void {
  const next = nameFromCharacters(typed.value, '')
  if (!next) {
    error.value = 'Enter 1 to 4 Chinese characters.'
    return
  }
  error.value = ''
  currentName.value = next
}

function pickSurname(character: string): void {
  const given = currentName.value?.givenName || '明安'
  const next = nameFromCharacters(character + given, '')
  if (next) currentName.value = next
  trackSurnameSelection(character)
}

function openPicker(): void {
  pickerOpen.value = true
}

function closePicker(): void {
  pickerOpen.value = false
}
</script>

<template>
  <section class="workbench">
    <div class="manual">
      <label for="chinese-name">Or type a Chinese name</label>
      <div class="row">
        <input
          id="chinese-name"
          v-model="typed"
          type="text"
          maxlength="8"
          placeholder="e.g. 王明安"
          enterkeyhint="done"
          @keydown.enter.prevent="applyTyped"
        >
        <button type="button" @click="applyTyped">Use this name</button>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p class="hint">Every module below uses the current Chinese name. Pick a common surname to try a module right away.</p>
      <div class="chips" role="list">
        <button
          v-for="surname in surnames"
          :key="surname.character"
          type="button"
          class="chip"
          :class="{ on: currentName?.surname === surname.character }"
          @click="pickSurname(surname.character)"
        >
          {{ surname.character }}
        </button>
        <button
          type="button"
          class="chip more"
          aria-haspopup="dialog"
          :aria-expanded="pickerOpen"
          @click="openPicker"
        >
          More
        </button>
      </div>
      <SurnamePickerModal
        :open="pickerOpen"
        @close="closePicker"
        @pick="pickSurname"
      />
      <p v-if="!generatorOn" class="hint">The English-name generator is turned off. Type or pick a Chinese name to continue.</p>
    </div>

    <article v-if="currentName" class="result" aria-live="polite">
      <p class="eyebrow">Current name</p>
      <p class="hanzi">{{ currentName.characters }}</p>
      <p class="pinyin">{{ currentName.pinyin }}</p>
      <p class="meaning">{{ currentName.meaning }}</p>
      <p v-if="currentName.englishName" class="english">From {{ currentName.englishName }}</p>
    </article>
  </section>
</template>

<style scoped>
.workbench {
  display: grid;
  gap: 1rem;
}

label {
  display: block;
  font-size: 0.875rem;
  font-weight: 600;
  margin-bottom: 0.4rem;
}

.row {
  display: flex;
  gap: 0.5rem;
}

input {
  flex: 1;
  min-width: 0;
  min-height: 3rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  font: inherit;
  font-size: 1rem;
  background: #fff;
}

button {
  min-height: 3rem;
  border: 0;
  border-radius: 0.6rem;
  background: #1c1917;
  color: #fafaf9;
  font: inherit;
  font-weight: 600;
  padding: 0 0.9rem;
  cursor: pointer;
}

.hint, .error { margin: 0.45rem 0 0; font-size: 0.875rem; }
.hint { color: #57534e; }
.error { color: #9f1239; }

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-top: 0.7rem;
}

.chip {
  min-height: 2.75rem;
  min-width: 2.75rem;
  background: #fff;
  color: #1c1917;
  border: 1px solid #d6d3d1;
  font-size: 1.05rem;
  font-weight: 500;
}

.chip.on {
  background: #1c1917;
  color: #fafaf9;
  border-color: #1c1917;
}

.chip.more {
  min-width: 4.5rem;
  padding: 0 0.85rem;
  font-size: 0.95rem;
  font-weight: 650;
}

.result {
  background: #1c1917;
  color: #fafaf9;
  border-radius: 1rem;
  padding: 1.1rem 1.15rem 1.2rem;
}

.eyebrow {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #d6d3d1;
}

.hanzi {
  margin: 0.35rem 0 0;
  font-size: clamp(2.2rem, 8vw, 3.2rem);
  line-height: 1.1;
  font-family: "Songti SC", "Noto Serif SC", serif;
}

.pinyin, .meaning, .english {
  margin: 0.35rem 0 0;
}

.pinyin { color: #e7e5e4; }
.meaning, .english { color: #d6d3d1; font-size: 0.95rem; }

@media (max-width: 40rem) {
  .row { flex-direction: column; }
}
</style>
