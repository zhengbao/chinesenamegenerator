<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import { lookupSurname } from '../../shared/surnames/lookup'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()
const record = computed(() => lookupSurname(currentName.value?.surname || ''))
</script>

<template>
  <SectionCard
    title="Surname guide"
    summary="Origin, literal meaning, and a short note on how the surname is read."
  >
    <div v-if="record" class="stack">
      <p class="lead">
        <span class="han">{{ record.character }}</span>
        <span>{{ record.pinyin }}</span>
      </p>
      <p><strong>Literal sense of the character.</strong> {{ record.literalMeaning }}.</p>
      <p>{{ record.meaningNote }}</p>
      <h3>Origin</h3>
      <p>{{ record.origin }}</p>
      <p class="source">Source note: traditional surname histories, summarized in English for this site. Ranking and distribution figures come from the official National Name Reports listed in the repository.</p>
    </div>
    <p v-else class="fallback">
      No curated origin note is stored for the surname {{ currentName?.surname }}.
      This site does not invent a lineage. Try one of the common surnames above, or add a record later.
    </p>
  </SectionCard>
</template>

<style scoped>
.stack { display: grid; gap: 0.7rem; }
.lead { display: flex; align-items: baseline; gap: 0.6rem; margin: 0; }
.han { font-size: 2rem; font-family: "Songti SC", "Noto Serif SC", serif; }
h3 { margin: 0.3rem 0 0; font-size: 1rem; }
p { margin: 0; }
.source, .fallback { color: #57534e; font-size: 0.92rem; }
</style>
