<script setup lang="ts">
import { useCurrentName } from '../../shared/name/useCurrentName'
import SectionCard from '../../shared/ui/SectionCard.vue'

const currentName = useCurrentName()
const copied = ref('')

const templates = computed(() => {
  const name = currentName.value
  if (!name) return []
  const english = name.englishName
  const who = english || name.characters
  return [
    {
      id: 'classmates',
      title: 'Meeting classmates',
      text: english
        ? `Hi, I'm ${english}. My Chinese name is ${name.characters}, pronounced ${name.pinyin}. ${name.meaning} Nice to meet you.`
        : `Hi, my Chinese name is ${name.characters}, pronounced ${name.pinyin}. ${name.meaning} Nice to meet you.`,
    },
    {
      id: 'work',
      title: 'At work',
      text: english
        ? `Hello, my name is ${english}. In Chinese I go by ${name.characters} (${name.pinyin}). Please feel free to use either name.`
        : `Hello. In Chinese I go by ${name.characters} (${name.pinyin}).`,
    },
    {
      id: 'exchange',
      title: 'Language exchange',
      text: `I'm learning Chinese. My Chinese name is ${name.characters}, ${name.pinyin}. I'd love to practice introductions with you.`,
    },
    {
      id: 'short',
      title: 'Short introduction',
      text: `${name.characters} — ${name.pinyin}. You can call me ${who}.`,
    },
  ]
})

async function copyText(id: string, text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = id
  } catch {
    copied.value = ''
  }
}
</script>

<template>
  <SectionCard
    title="Self-introduction templates"
    summary="English introductions that include the Chinese name, pinyin, and meaning."
  >
    <article v-for="item in templates" :key="item.id" class="template">
      <div class="head">
        <h3>{{ item.title }}</h3>
        <button type="button" @click="copyText(item.id, item.text)">
          {{ copied === item.id ? 'Copied' : 'Copy' }}
        </button>
      </div>
      <p>{{ item.text }}</p>
    </article>
  </SectionCard>
</template>

<style scoped>
.template + .template { margin-top: 0.9rem; }
.head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
}
h3 { margin: 0; font-size: 1rem; }
p { margin: 0.4rem 0 0; }
button {
  min-height: 2.4rem;
  border: 1px solid #d6d3d1;
  background: #fff;
  border-radius: 999px;
  padding: 0 0.8rem;
  font: inherit;
  cursor: pointer;
}
</style>
