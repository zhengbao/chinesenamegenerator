<script setup lang="ts">
import { generateChineseName } from './generate'
import { useCurrentName } from '../../shared/name/useCurrentName'

const englishName = ref('')
const currentName = useCurrentName()
const error = ref('')

function onGenerate(): void {
  const value = englishName.value.trim()
  if (!value) {
    error.value = 'Enter an English name first.'
    return
  }
  error.value = ''
  currentName.value = generateChineseName(value)
}
</script>

<template>
  <form class="generator" @submit.prevent="onGenerate">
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
      This local generator picks a Chinese surname and given name from built-in lists.
      The same English name always produces the same result.
    </p>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <button type="submit">Generate</button>
  </form>
</template>

<style scoped>
.generator {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

label {
  font-size: 0.875rem;
  font-weight: 600;
}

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

input:focus {
  outline: 2px solid #1c1917;
  outline-offset: 1px;
}

.hint,
.error {
  margin: 0;
  font-size: 0.875rem;
}

.hint { color: #57534e; }
.error { color: #9f1239; }

button {
  min-height: 3rem;
  margin-top: 0.25rem;
  border: 0;
  border-radius: 0.6rem;
  background: #1c1917;
  color: #fafaf9;
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

button:hover { background: #292524; }

button:focus-visible {
  outline: 2px solid #1c1917;
  outline-offset: 2px;
}
</style>
