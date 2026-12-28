<script setup lang="ts">
import NameWorkbench from '../shared/name/NameWorkbench.vue'
import { listModules } from '../shared/modules/registry'
import { useCurrentName } from '../shared/name/useCurrentName'

const currentName = useCurrentName()
const modules = listModules()
const generator = modules.find((mod) => mod.id === 'name-generator')
const featureModules = modules.filter((mod) => mod.id !== 'name-generator')

useSeoMeta({
  title: 'Chinese Name Generator',
  description: 'Generate a Chinese name from an English name or a guided builder, then check the name and explore the surname, strokes, forms of address, and a business card.',
  ogTitle: 'Chinese Name Generator',
  ogDescription: 'Generate a Chinese name from an English name or a guided builder, then check the name and explore the surname, strokes, forms of address, and a business card.',
  ogUrl: 'https://chinesenamegenerator.app/',
})
</script>

<template>
  <main>
    <header class="hero">
      <h1>Chinese Name Generator</h1>
      <p class="subtitle">Turn an English name into a Chinese name, or build one from personality and meaning, then check how it reads.</p>
    </header>

    <section v-if="generator" class="panel">
      <component :is="generator.component" />
    </section>

    <NameWorkbench />

    <nav v-if="currentName && featureModules.length" class="jump" aria-label="Feature modules">
      <a v-for="mod in featureModules" :key="mod.id" :href="`#${mod.id}`">{{ mod.title }}</a>
    </nav>

    <div v-if="currentName" class="modules">
      <div v-for="mod in featureModules" :id="mod.id" :key="mod.id" class="module">
        <component :is="mod.component" />
      </div>
    </div>

    <p v-else class="empty">Generate a name, or type a Chinese name, to open the surname modules.</p>

    <footer>
      <p>
        Surname rankings use the Ministry of Public Security 2020 National Name Report.
        Leading provinces come from the 2021 National Name Report.
        Stroke data comes from Make Me a Hanzi. Font and data licenses are listed in the project README.
      </p>
    </footer>
  </main>
</template>

<style scoped>
main {
  width: min(100%, 46rem);
  margin: 0 auto;
  padding: 2.5rem 1.1rem 3rem;
}

.hero h1 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: clamp(2rem, 6vw, 2.75rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
}

.subtitle {
  margin: 0.75rem 0 0;
  color: #57534e;
  font-size: 1.05rem;
}

.panel, .workbench, .modules, .empty, .jump {
  margin-top: 1.25rem;
}

.jump {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.jump a {
  flex: 0 0 auto;
  color: #1c1917;
  text-decoration: none;
  border: 1px solid #d6d3d1;
  background: #fff;
  border-radius: 999px;
  padding: 0.4rem 0.75rem;
  font-size: 0.9rem;
}

.modules {
  display: grid;
  gap: 1rem;
}

.empty, footer p {
  color: #57534e;
}

footer {
  margin-top: 1.5rem;
  font-size: 0.88rem;
}

@media (max-width: 40rem) {
  main { padding-top: 1.5rem; }
}
</style>
