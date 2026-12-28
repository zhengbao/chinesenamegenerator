<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import { nameFromCharacters } from '../../shared/name/manualName'
import SectionCard from '../../shared/ui/SectionCard.vue'
import { analyzeName } from './analyze'
import { trackNameCheckup } from '../../shared/analytics/trackPreference'

const currentName = useCurrentName()
const strokeCounts = ref<Record<string, number>>({})

const report = computed(() => {
  if (!currentName.value) return null
  return analyzeName(currentName.value, strokeCounts.value)
})

function shardIndex(character: string): number {
  return (character.codePointAt(0) || 0) % 16
}

async function loadStrokes(characters: string): Promise<void> {
  if (!import.meta.client) return
  const next = { ...strokeCounts.value }
  const needed = [...characters].filter((character) => next[character] === undefined)
  const shards = [...new Set(needed.map(shardIndex))]
  await Promise.all(shards.map(async (index) => {
    try {
      const response = await fetch(`/hanzi/${index}.json`)
      if (!response.ok) return
      const data = await response.json() as Record<string, { strokes: string[] }>
      for (const character of needed) {
        if (shardIndex(character) !== index) continue
        next[character] = data[character]?.strokes.length ?? 0
      }
    } catch {
      // Stroke counts are optional; the rest of the checkup still runs.
    }
  }))
  strokeCounts.value = next
}

const lastTrackedCheckup = ref('')

watch(() => currentName.value?.characters, async (characters) => {
  if (!characters) return
  await loadStrokes(characters)
  if (!import.meta.client) return
  const current = report.value
  if (!current || currentName.value?.characters !== characters) return
  if (lastTrackedCheckup.value === characters) return
  lastTrackedCheckup.value = characters
  trackNameCheckup(current.overall)
}, { immediate: true })

function applySuggestion(characters: string): void {
  const next = nameFromCharacters(characters, currentName.value?.englishName || '')
  if (next) currentName.value = next
}

function badgeLabel(severity: string): string {
  if (severity === 'avoid') return 'Avoid'
  if (severity === 'caution') return 'Caution'
  return 'Pass'
}
</script>

<template>
  <SectionCard
    title="Name checkup"
    summary="A local review of the current Chinese name, including typed names and English-ear pronunciation traps."
  >
    <div v-if="report" class="stack">
      <p class="verdict" :class="report.overall">{{ report.verdict }}</p>
      <article
        v-for="card in report.cards"
        :key="card.id"
        class="check"
        :class="[card.severity, { priority: card.id === 'sensitive' || card.id === 'phonetic' }]"
      >
        <header>
          <h3>{{ card.title }}</h3>
          <span class="badge" :class="card.severity">{{ badgeLabel(card.severity) }}</span>
        </header>
        <p>{{ card.explanation }}</p>
        <div v-if="card.suggestions.length" class="suggestions">
          <button
            v-for="item in card.suggestions"
            :key="item.characters"
            type="button"
            @click="applySuggestion(item.characters)"
          >
            {{ item.label }}
          </button>
        </div>
      </article>
    </div>
  </SectionCard>
</template>

<style scoped>
.stack { display: grid; gap: 0.75rem; }
.verdict {
  margin: 0;
  padding: 0.75rem 0.85rem;
  border-radius: 0.75rem;
  font-weight: 700;
}
.verdict.pass { background: #ecfdf3; color: #166534; }
.verdict.caution { background: #fffbeb; color: #92400e; }
.verdict.avoid { background: #fff1f2; color: #9f1239; }
.check {
  border: 1px solid #e7e5e4;
  border-radius: 0.8rem;
  padding: 0.8rem 0.85rem;
  display: grid;
  gap: 0.4rem;
}
.check.priority.avoid, .check.priority.caution {
  border-color: #9f1239;
  background: #fff7f7;
}
.check header {
  display: flex;
  justify-content: space-between;
  gap: 0.6rem;
  align-items: center;
}
h3 { margin: 0; font-size: 1rem; }
p { margin: 0; }
.badge {
  flex: 0 0 auto;
  border-radius: 999px;
  padding: 0.15rem 0.55rem;
  font-size: 0.78rem;
  font-weight: 700;
}
.badge.pass { background: #dcfce7; color: #166534; }
.badge.caution { background: #fef3c7; color: #92400e; }
.badge.avoid { background: #ffe4e6; color: #9f1239; }
.suggestions { display: flex; flex-wrap: wrap; gap: 0.4rem; }
.suggestions button {
  min-height: 2.5rem;
  border: 1px solid #d6d3d1;
  border-radius: 999px;
  background: #fff;
  color: #1c1917;
  font: inherit;
  padding: 0 0.75rem;
  cursor: pointer;
}
</style>
