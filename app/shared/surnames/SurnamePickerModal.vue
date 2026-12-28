<script setup lang="ts">
import { listTopSurnames } from './lookup'
import type { SurnameRecord } from './types'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
  pick: [character: string]
}>()

const surnames = listTopSurnames()
const query = ref('')
const dialogRef = ref<HTMLElement | null>(null)
const searchRef = ref<HTMLInputElement | null>(null)
const previouslyFocused = ref<HTMLElement | null>(null)

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return surnames
  return surnames.filter((surname) => matchesQuery(surname, needle))
})

function matchesQuery(surname: SurnameRecord, needle: string): boolean {
  return (
    surname.character.includes(needle)
    || surname.pinyin.toLowerCase().includes(needle)
    || String(surname.rank2020).includes(needle)
    || `#${surname.rank2020}`.includes(needle)
  )
}

function close(): void {
  emit('close')
}

function pick(character: string): void {
  emit('pick', character)
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !dialogRef.value) return
  const focusable = [...dialogRef.value.querySelectorAll<HTMLElement>(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
  )].filter((el) => !el.hasAttribute('disabled'))
  if (!focusable.length) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(() => props.open, async (open) => {
  if (open) {
    previouslyFocused.value = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    query.value = ''
    document.body.style.overflow = 'hidden'
    await nextTick()
    searchRef.value?.focus()
    return
  }
  document.body.style.overflow = ''
  previouslyFocused.value?.focus()
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="backdrop"
      @click.self="close"
    >
      <div
        ref="dialogRef"
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="surname-picker-title"
      >
        <header class="dialog-head">
          <div>
            <h2 id="surname-picker-title">Top 100 surnames</h2>
            <p>Official 2020 ranking, from #1 to #100. Choose a surname to use it across every module.</p>
          </div>
          <button type="button" class="close" aria-label="Close surname list" @click="close">
            Close
          </button>
        </header>

        <label class="search-label" for="surname-picker-search">Search by character, pinyin, or rank</label>
        <input
          id="surname-picker-search"
          ref="searchRef"
          v-model="query"
          type="search"
          autocomplete="off"
          placeholder="e.g. Qin, 覃, or 92"
        >

        <p class="count" aria-live="polite">
          {{ filtered.length }} of {{ surnames.length }} surnames
        </p>

        <div class="list" role="listbox" aria-label="Top 100 surnames">
          <button
            v-for="surname in filtered"
            :key="surname.character"
            type="button"
            class="item"
            role="option"
            @click="pick(surname.character)"
          >
            <span class="rank">#{{ surname.rank2020 }}</span>
            <span class="han">{{ surname.character }}</span>
            <span class="pinyin">{{ surname.pinyin }}</span>
          </button>
          <p v-if="!filtered.length" class="empty">No surname matches that search.</p>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 40;
  display: grid;
  place-items: end center;
  padding: 0;
  background: rgba(28, 25, 23, 0.48);
}

.dialog {
  display: grid;
  grid-template-rows: auto auto auto auto minmax(0, 1fr);
  width: min(100%, 40rem);
  max-height: min(92vh, 44rem);
  background: #fff;
  color: #1c1917;
  border-radius: 1rem 1rem 0 0;
  box-shadow: 0 16px 40px rgba(28, 25, 23, 0.18);
  padding: 1rem 1rem 0.85rem;
}

.dialog-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
}

h2 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.3rem;
  font-weight: 600;
}

.dialog-head p, .count, .empty, .search-label {
  margin: 0.3rem 0 0;
  color: #57534e;
  font-size: 0.9rem;
}

.close {
  flex: 0 0 auto;
  min-height: 2.75rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  background: #fff;
  color: #1c1917;
  font: inherit;
  font-weight: 600;
  padding: 0 0.85rem;
  cursor: pointer;
}

.search-label {
  display: block;
  margin-top: 0.9rem;
  font-weight: 600;
  color: #1c1917;
}

input {
  width: 100%;
  min-height: 3rem;
  margin-top: 0.4rem;
  padding: 0.7rem 0.85rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  font: inherit;
  font-size: 1rem;
  background: #fff;
}

input:focus {
  outline: 2px solid #1c1917;
  outline-offset: 1px;
}

.count { margin-top: 0.55rem; }

.list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.45rem;
  margin-top: 0.7rem;
  padding: 0 0 0.4rem;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}

.item {
  display: grid;
  grid-template-columns: 2.6rem 1.6rem 1fr;
  align-items: center;
  gap: 0.35rem;
  min-height: 2.85rem;
  border: 1px solid #e7e5e4;
  border-radius: 0.7rem;
  background: #fafaf9;
  color: inherit;
  font: inherit;
  text-align: left;
  padding: 0.4rem 0.55rem;
  cursor: pointer;
}

.item:hover, .item:focus-visible {
  border-color: #1c1917;
  background: #fff;
}

.rank { color: #57534e; font-size: 0.82rem; font-variant-numeric: tabular-nums; }
.han { font-size: 1.2rem; font-family: "Songti SC", "Noto Serif SC", serif; }
.pinyin { color: #44403c; font-size: 0.92rem; }

.empty { grid-column: 1 / -1; padding: 0.8rem 0.2rem; }

@media (min-width: 40rem) {
  .backdrop {
    place-items: center;
    padding: 1.25rem;
  }

  .dialog {
    border-radius: 1rem;
    max-height: min(86vh, 42rem);
  }

  .list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 24rem) {
  .list { grid-template-columns: 1fr; }
}
</style>
