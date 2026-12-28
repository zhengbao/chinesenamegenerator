<script setup lang="ts">
import NameWorkbench from '../shared/name/NameWorkbench.vue'
import NamingFlowGuide from '../shared/name/NamingFlowGuide.vue'
import { listModules } from '../shared/modules/registry'
import { useCurrentName } from '../shared/name/useCurrentName'
import { nameFromCharacters } from '../shared/name/manualName'
import { listTopSurnames } from '../shared/surnames/lookup'
import { surnameSlug } from '../shared/surnames/slugs'
import { HOME_FAQ } from '../shared/seo/faq'
import {
  HOME_DESCRIPTION,
  HOME_TITLE,
  OG_IMAGE_URL,
  SITE_NAME,
  SITE_URL,
} from '../shared/seo/site'

const currentName = useCurrentName()
const modules = listModules()
const generator = modules.find((mod) => mod.id === 'name-generator')
const popularRankings = modules.find((mod) => mod.id === 'popular-rankings')
const checkupModule = modules.find((mod) => mod.id === 'name-checkup')
const exportModule = modules.find((mod) => mod.id === 'business-card')
const exploreModules = modules.filter((mod) => (
  mod.id !== 'name-generator'
  && mod.id !== 'popular-rankings'
  && mod.id !== 'name-checkup'
  && mod.id !== 'business-card'
))
const createCue = ref(false)
let createCueTimer: ReturnType<typeof setTimeout> | null = null
const route = useRoute()

function flashCreateStep(): void {
  createCue.value = true
  if (createCueTimer) clearTimeout(createCueTimer)
  createCueTimer = setTimeout(() => {
    createCue.value = false
  }, 1800)
}

onBeforeUnmount(() => {
  if (createCueTimer) clearTimeout(createCueTimer)
})

const popularSurnames = listTopSurnames().slice(0, 16).map((record) => ({
  ...record,
  slug: surnameSlug(record.character) || '',
}))

function applySurnameQuery(): void {
  const raw = route.query.surname
  const value = Array.isArray(raw) ? raw[0] : raw
  if (!value) return
  const surname = [...String(value)].filter((ch) => /\p{Script=Han}/u.test(ch)).join('')
  if (!surname) return
  const given = currentName.value?.givenName || '明安'
  const next = nameFromCharacters(surname + given, currentName.value?.englishName || '')
  if (next) currentName.value = next
}

applySurnameQuery()
watch(() => route.query.surname, () => applySurnameQuery())

useSeoMeta({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  ogTitle: HOME_TITLE,
  ogDescription: HOME_DESCRIPTION,
  ogUrl: `${SITE_URL}/`,
  ogImage: OG_IMAGE_URL,
  ogType: 'website',
  ogSiteName: SITE_NAME,
  twitterCard: 'summary_large_image',
  twitterTitle: HOME_TITLE,
  twitterDescription: HOME_DESCRIPTION,
  twitterImage: OG_IMAGE_URL,
})

useHead({
  link: [{ rel: 'canonical', href: `${SITE_URL}/` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Any',
        description: HOME_DESCRIPTION,
        image: OG_IMAGE_URL,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: HOME_FAQ.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      }),
    },
  ],
})
</script>

<template>
  <main>
    <nav class="site-nav" aria-label="Site">
      <NuxtLink to="/">Chinese Name Generator</NuxtLink>
      <NuxtLink to="/surnames">Top 100 surnames</NuxtLink>
    </nav>

    <header class="hero">
      <h1>Chinese Name Generator</h1>
      <p class="subtitle">Turn an English name into a Chinese name, or build one from personality and meaning, then check how it reads.</p>
    </header>

    <NamingFlowGuide
      :checkup-id="checkupModule?.id || 'name-checkup'"
      explore-id="step-explore"
      :export-id="exportModule?.id || 'business-card'"
      @need-name="flashCreateStep"
    />

    <section
      id="step-create"
      class="step-block"
      :class="{ cue: createCue }"
      aria-labelledby="step-create-label"
    >
      <p id="step-create-label" class="step-kicker">Step 1 · Create</p>
      <section v-if="generator" class="panel">
        <component :is="generator.component" />
      </section>
      <NameWorkbench />
    </section>

    <div v-if="currentName" class="modules">
      <section
        v-if="checkupModule"
        :id="checkupModule.id"
        class="module step-block"
        aria-labelledby="step-checkup-label"
      >
        <p id="step-checkup-label" class="step-kicker">Step 2 · Checkup</p>
        <component :is="checkupModule.component" />
      </section>

      <section
        v-if="exploreModules.length"
        id="step-explore"
        class="module step-block"
        aria-labelledby="step-explore-label"
      >
        <p id="step-explore-label" class="step-kicker">Step 3 · Explore & Practice</p>
        <nav class="subnav" aria-label="Explore and practice modules">
          <a v-for="mod in exploreModules" :key="mod.id" :href="`#${mod.id}`">{{ mod.title }}</a>
        </nav>
        <div class="explore-modules">
          <div v-for="mod in exploreModules" :id="mod.id" :key="mod.id" class="module">
            <component :is="mod.component" />
          </div>
        </div>
      </section>

      <section
        v-if="exportModule"
        :id="exportModule.id"
        class="module step-block"
        aria-labelledby="step-export-label"
      >
        <p id="step-export-label" class="step-kicker">Step 4 · Export Card</p>
        <component :is="exportModule.component" />
      </section>
    </div>

    <p v-else class="empty">Generate a name, or type a Chinese name, to open the surname modules.</p>

    <section v-if="popularRankings" class="panel">
      <component :is="popularRankings.component" />
    </section>

    <section class="editorial">
      <h2>How Chinese names work</h2>
      <p>
        A Chinese personal name puts the surname first, then a given name of one or two characters.
        Most modern names are two or three characters in total, such as 王明 or 王明安.
        A natural name uses a real family name and characters with meaning.
        Literal transliteration of an English name, such as 迈克尔, is readable as a foreign sound, but it does not work as an everyday Chinese name.
      </p>
    </section>

    <section class="editorial">
      <h2>How Name Checkup protects you</h2>
      <p>
        After you generate or type a name, Name Checkup looks for sensitive or offensive wording,
        joke-name homophones, surname authenticity, and gender or generational feel.
        It also runs an English-ear pronunciation check: adjacent syllables such as 尼格 can sound
        uncomfortably close to a severe English slur, and ordinary surnames such as Wang or Shi
        can be misread from unaccented Latin spelling. The Chinese names themselves remain normal and respected.
      </p>
    </section>

    <section class="editorial">
      <h2>Popular Chinese surnames</h2>
      <p>These are among the most common surnames in the official 2020 ranking. Open a surname page for origin, rank, and name ideas.</p>
      <ul class="surname-grid">
        <li v-for="item in popularSurnames" :key="item.character">
          <NuxtLink :to="`/surnames/${item.slug}`">
            <span class="han">{{ item.character }}</span>
            <span>{{ item.pinyin }} · #{{ item.rank2020 }}</span>
          </NuxtLink>
        </li>
      </ul>
      <p>
        <NuxtLink to="/surnames">Browse all top 100 Chinese surnames</NuxtLink>
      </p>
    </section>

    <section class="editorial faq">
      <h2>Frequently asked questions</h2>
      <article v-for="item in HOME_FAQ" :key="item.question">
        <h3>{{ item.question }}</h3>
        <p>{{ item.answer }}</p>
      </article>
    </section>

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

.site-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  margin-bottom: 1.25rem;
  font-size: 0.92rem;
}

.site-nav a {
  color: #1c1917;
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

.panel, .workbench, .modules, .empty, .step-block {
  margin-top: 1.25rem;
}

.step-block {
  scroll-margin-top: 0.85rem;
}

.step-block.cue {
  outline: 2px solid #1c1917;
  outline-offset: 6px;
  border-radius: 1rem;
}

.step-kicker {
  margin: 0 0 0.55rem;
  color: #57534e;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 0.82rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.subnav {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin: 0 0 0.9rem;
}

.subnav a {
  flex: 0 0 auto;
  color: #1c1917;
  text-decoration: none;
  border: 1px solid #d6d3d1;
  background: #fff;
  border-radius: 999px;
  padding: 0.4rem 0.75rem;
  font-size: 0.9rem;
}

.subnav a:focus-visible {
  outline: 2px solid #1c1917;
  outline-offset: 2px;
}

.modules,
.explore-modules {
  display: grid;
  gap: 1rem;
}

.explore-modules .module {
  scroll-margin-top: 0.85rem;
}

.empty, footer p {
  color: #57534e;
}

.editorial {
  margin-top: 2rem;
  padding-top: 0.4rem;
}

.editorial h2 {
  margin: 0 0 0.6rem;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.45rem;
  font-weight: 600;
}

.editorial p, .faq p {
  margin: 0;
  color: #44403c;
}

.editorial a {
  color: #1c1917;
}

.surname-grid {
  list-style: none;
  margin: 0.9rem 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: 0.55rem;
}

.surname-grid a {
  display: grid;
  gap: 0.15rem;
  padding: 0.7rem 0.75rem;
  background: #fff;
  border: 1px solid #e7e5e4;
  border-radius: 0.75rem;
  color: #1c1917;
  text-decoration: none;
}

.surname-grid .han {
  font-family: "Songti SC", "Noto Serif SC", serif;
  font-size: 1.4rem;
}

.faq article {
  margin-top: 0.9rem;
}

.faq h3 {
  margin: 0 0 0.3rem;
  font-size: 1.02rem;
}

footer {
  margin-top: 1.5rem;
  font-size: 0.88rem;
}

@media (max-width: 40rem) {
  main { padding-top: 1.5rem; }
}
</style>
