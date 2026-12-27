<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import { listSurnameRecords, lookupSurname } from '../../shared/surnames/lookup'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()
const record = computed(() => lookupSurname(currentName.value?.surname || ''))
const topShare = listSurnameRecords()[0]?.sharePercent || 1

const barWidth = computed(() => {
  if (!record.value) return '0%'
  return `${Math.max(4, (record.value.sharePercent / topShare) * 100)}%`
})

function populationLabel(thousands: number): string {
  if (thousands >= 1000) {
    const millions = thousands / 1000
    return `${millions.toFixed(millions >= 10 ? 1 : 2)} million`
  }
  return `${thousands.toLocaleString('en-US')} thousand`
}
</script>

<template>
  <SectionCard
    title="Where the surname is common"
    summary="National rank and the province with the most bearers, from a cited 2013 table."
  >
    <div v-if="record" class="stack">
      <dl>
        <div>
          <dt>2013 rank</dt>
          <dd>{{ record.rank2013 }}</dd>
        </div>
        <div>
          <dt>Share of population</dt>
          <dd>{{ record.sharePercent.toFixed(2) }}%</dd>
        </div>
        <div>
          <dt>Approximate population</dt>
          <dd>{{ populationLabel(record.populationThousands) }}</dd>
        </div>
        <div>
          <dt>Province with the most bearers</dt>
          <dd>{{ record.provinceWithMost }}</dd>
        </div>
      </dl>
      <div class="bar-block">
        <p>Share compared with the largest surname in the same table</p>
        <div class="track" aria-hidden="true">
          <div class="bar" :style="{ width: barWidth }" />
        </div>
      </div>
      <p>{{ record.distributionNote }}</p>
      <p class="source">
        Figures come from the 2013 Fuxi Institution ranking reproduced on Wikipedia’s list of common Chinese surnames.
        They are rounded source figures, not a live census.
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
.bar-block p, .source, .fallback { margin: 0; }
.bar-block p, .source, .fallback { color: #57534e; font-size: 0.92rem; }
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
