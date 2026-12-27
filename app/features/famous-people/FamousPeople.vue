<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import { lookupSurname } from '../../shared/surnames/lookup'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()
const record = computed(() => lookupSurname(currentName.value?.surname || ''))
</script>

<template>
  <SectionCard
    title="Famous people"
    summary="A few well-known historical or public figures with this surname."
  >
    <ul v-if="record" class="people">
      <li v-for="person in record.famousPeople" :key="person.nameZh">
        <p class="name">{{ person.name }} <span>{{ person.nameZh }}</span></p>
        <p class="years">{{ person.years }}</p>
        <p>{{ person.note }}</p>
      </li>
    </ul>
    <p v-else class="fallback">
      No curated list of famous people is stored for {{ currentName?.surname }}.
      Nothing is invented to fill the gap.
    </p>
  </SectionCard>
</template>

<style scoped>
.people {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.8rem;
}

li {
  border-top: 1px solid #e7e5e4;
  padding-top: 0.7rem;
}

.name { margin: 0; font-weight: 650; }
.name span { font-weight: 500; margin-left: 0.35rem; }
.years, .fallback { margin: 0.15rem 0 0; color: #57534e; }
li p:last-child { margin: 0.25rem 0 0; }
</style>
