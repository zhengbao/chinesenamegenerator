<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import { lookupSurname } from '../../shared/surnames/lookup'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()
const record = computed(() => lookupSurname(currentName.value?.surname || ''))
const topPopulation = 101.5

const hasOfficialPopulation = computed(() => {
  return Boolean(record.value?.populationMillions && record.value.populationYear)
})

const barWidth = computed(() => {
  if (!record.value?.populationMillions) return '0%'
  return `${Math.max(4, (record.value.populationMillions / topPopulation) * 100)}%`
})

function populationLabel(millions: number): string {
  if (millions >= 10) return `${millions.toFixed(1)} million`
  return `${millions.toFixed(2)} million`
}

const topFive = new Set(['王', '李', '张', '刘', '陈'])
</script>

<template>
  <SectionCard
    title="Where the surname is common"
    summary="Official 2020 national rank and the province with the most bearers in the 2021 report."
  >
    <div v-if="record && record.rank2020" class="stack">
      <dl>
        <div>
          <dt>2020 rank</dt>
          <dd>#{{ record.rank2020 }}</dd>
        </div>
        <div v-if="record.provinceWithMost">
          <dt>Province with the most bearers</dt>
          <dd>{{ record.provinceWithMost }}</dd>
        </div>
        <div v-if="hasOfficialPopulation && record.populationMillions && record.populationYear">
          <dt>{{ record.populationYear }} registered population</dt>
          <dd>{{ populationLabel(record.populationMillions) }}</dd>
        </div>
      </dl>
      <p v-if="topFive.has(record.character)" class="note">
        The 2020 National Name Report states that Wang, Li, Zhang, Liu, and Chen together accounted for 30.8% of the registered population.
      </p>
      <div v-if="hasOfficialPopulation" class="bar-block">
        <p>Registered population compared with Wang, the largest published figure in the same official series</p>
        <div class="track" aria-hidden="true">
          <div class="bar" :style="{ width: barWidth }" />
        </div>
      </div>
      <p>{{ record.distributionNote }}</p>
      <p class="source">
        Rank order comes from the Ministry of Public Security 2020 National Name Report.
        The leading province comes from Table 4 of the 2021 National Name Report.
        Individual population counts appear only when an official report published them.
        The 2019 report also stated that the top 100 surnames accounted for 85.9% of the registered population.
      </p>
    </div>
    <div v-else-if="record" class="stack">
      <p>{{ record.distributionNote }}</p>
      <p class="source">
        This surname is outside the official 2020 top 100. No rank, province, or population figure is shown without a published source.
      </p>
    </div>
    <p v-else class="fallback">
      No distribution figures are stored for {{ currentName?.surname }}.
      This site does not estimate a province or a percentage without a source.
    </p>
  </SectionCard>
</template>

<style scoped>
.stack { display: grid; gap: 0.85rem; }
dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
  margin: 0;
}
dt { color: #57534e; font-size: 0.8rem; }
dd { margin: 0.15rem 0 0; font-weight: 650; }
.bar-block p, .source, .fallback, .note { margin: 0; }
.bar-block p, .source, .fallback, .note { color: #57534e; font-size: 0.92rem; }
.track {
  margin-top: 0.4rem;
  height: 0.7rem;
  background: #e7e5e4;
  border-radius: 999px;
  overflow: hidden;
}
.bar {
  height: 100%;
  background: #1c1917;
}
@media (max-width: 40rem) {
  dl { grid-template-columns: 1fr; }
}
</style>
