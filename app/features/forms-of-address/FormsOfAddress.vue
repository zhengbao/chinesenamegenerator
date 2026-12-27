<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()

const scenarios = computed(() => {
  const name = currentName.value
  if (!name) return []
  const surname = name.surname
  const given = name.givenName || name.characters
  const last = given.slice(-1) || surname
  return [
    {
      title: 'Friends',
      form: given,
      english: `Close friends usually use the given name, ${given}. A repeated syllable such as ${last}${last} can sound affectionate among peers.`,
    },
    {
      title: 'Workplace',
      form: `${surname}先生 / ${surname}女士`,
      english: `In a workplace, colleagues often use the surname plus a title: ${surname}先生 for a man, ${surname}女士 for a woman, or ${surname}老师 if the person teaches or mentors. A full name is safer in writing.`,
    },
    {
      title: 'Teachers and elders',
      form: `${surname}老师`,
      english: `With teachers and older people, use the surname and a respectful title. ${surname}老师 is common for teachers. Avoid using only the given name unless invited.`,
    },
    {
      title: 'Romantic partner',
      form: given,
      english: `Partners often use the given name ${given}, or a private nickname. Public titles such as 先生 are usually dropped in private.`,
    },
    {
      title: 'Family',
      form: given,
      english: `Family members often use the given name or a childhood nickname. Kinship titles such as 哥哥 or 姐姐 depend on the relationship, not on the surname alone.`,
    },
    {
      title: 'Online nickname',
      form: [...given].map((ch) => name.charactersDetail.find((item) => item.character === ch)?.pinyin).filter(Boolean).join('') || given,
      english: `Online, people often use pinyin of the given name, a short handle, or the full Chinese name. A clear handle based on ${given} is easy for English-speaking friends to read.`,
    },
  ]
})
</script>

<template>
  <SectionCard
    title="Forms of address"
    summary="How the same person might be addressed in different situations."
  >
    <ul class="list">
      <li v-for="item in scenarios" :key="item.title">
        <h3>{{ item.title }}</h3>
        <p class="form">{{ item.form }}</p>
        <p>{{ item.english }}</p>
      </li>
    </ul>
  </SectionCard>
</template>

<style scoped>
.list { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.8rem; }
li { border-top: 1px solid #e7e5e4; padding-top: 0.7rem; }
h3 { margin: 0; font-size: 1rem; }
.form { margin: 0.25rem 0; font-size: 1.15rem; }
p { margin: 0; }
</style>
