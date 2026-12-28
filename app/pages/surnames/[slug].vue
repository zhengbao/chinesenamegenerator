<script setup lang="ts">
import { listTopSurnames } from '../../shared/surnames/lookup'
import { listSurnameSlugs, surnameBySlug, surnameSlug } from '../../shared/surnames/slugs'
import { OG_IMAGE_URL, SITE_NAME, SITE_URL } from '../../shared/seo/site'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const record = computed(() => surnameBySlug(slug.value))

if (!record.value) {
  throw createError({ statusCode: 404, statusMessage: 'Surname not found' })
}

const current = computed(() => record.value!)
const all = listSurnameSlugs()
const related = computed(() => {
  const rank = current.value.rank2020 ?? 0
  const neighbors = all.filter((item) => {
    const other = item.record.rank2020 ?? 0
    return other === rank - 1 || other === rank + 1
  })
  const homophones = all.filter((item) =>
    item.record.character !== current.value.character
    && item.record.pinyin.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      === current.value.pinyin.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(),
  )
  const seen = new Set<string>()
  return [...homophones, ...neighbors].filter((item) => {
    if (seen.has(item.slug)) return false
    seen.add(item.slug)
    return true
  })
})

const latin = computed(() => current.value.pinyin.normalize('NFD').replace(/\p{M}/gu, ''))
const title = computed(() =>
  `${latin.value} (${current.value.character}) Chinese Surname: Meaning, Origin, #${current.value.rank2020} Rank & Name Ideas — Chinese Name Generator`,
)
const description = computed(() =>
  `${current.value.character} (${current.value.pinyin}) is ranked #${current.value.rank2020} in the MPS 2020 National Name Report. Literal sense: ${current.value.literalMeaning}. Leading province in 2021: ${current.value.provinceWithMost || 'not published'}.`,
)
const canonical = computed(() => `${SITE_URL}/surnames/${slug.value}`)
const topFive = new Set(['王', '李', '张', '刘', '陈'])

watch(record, (value) => {
  if (!value) {
    throw createError({ statusCode: 404, statusMessage: 'Surname not found' })
  }
})

useSeoMeta({
  title: () => title.value,
  description: () => description.value,
  ogTitle: () => title.value,
  ogDescription: () => description.value,
  ogUrl: () => canonical.value,
  ogImage: OG_IMAGE_URL,
  ogType: 'article',
  ogSiteName: SITE_NAME,
  twitterCard: 'summary_large_image',
  twitterTitle: () => title.value,
  twitterDescription: () => description.value,
  twitterImage: OG_IMAGE_URL,
})

useHead({
  link: [{ rel: 'canonical', href: canonical }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: computed(() => JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Surnames', item: `${SITE_URL}/surnames` },
          { '@type': 'ListItem', position: 3, name: `${current.value.character} ${latin.value}`, item: canonical.value },
        ],
      })),
    },
  ],
})

function populationLabel(millions: number): string {
  if (millions >= 10) return `${millions.toFixed(1)} million`
  return `${millions.toFixed(2)} million`
}

const nearbyCount = listTopSurnames().length
</script>

<template>
  <main v-if="record">
    <nav class="site-nav" aria-label="Breadcrumb">
      <NuxtLink to="/">Home</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink to="/surnames">Surnames</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>{{ record.character }} {{ latin }}</span>
    </nav>

    <header class="hero">
      <p class="rank">2020 rank #{{ record.rank2020 }} of {{ nearbyCount }}</p>
      <h1>
        <span class="han">{{ record.character }}</span>
        {{ latin }} Chinese surname
      </h1>
      <p class="lead">{{ record.pinyin }} · {{ record.literalMeaning }}</p>
    </header>

    <p class="cta-wrap">
      <NuxtLink class="cta" :to="`/?surname=${record.character}`">
        Generate a Chinese name with surname {{ record.character }}
      </NuxtLink>
    </p>

    <section>
      <h2>Meaning and origin</h2>
      <p><strong>Literal sense of the character.</strong> {{ record.literalMeaning }}.</p>
      <p>{{ record.meaningNote }}</p>
      <p>{{ record.origin }}</p>
    </section>

    <section>
      <h2>Official rank and distribution</h2>
      <dl>
        <div>
          <dt>2020 rank</dt>
          <dd>#{{ record.rank2020 }}</dd>
        </div>
        <div v-if="record.provinceWithMost">
          <dt>Province with the most bearers</dt>
          <dd>{{ record.provinceWithMost }}</dd>
        </div>
        <div v-if="record.populationMillions && record.populationYear">
          <dt>{{ record.populationYear }} registered population</dt>
          <dd>{{ populationLabel(record.populationMillions) }}</dd>
        </div>
      </dl>
      <p v-if="topFive.has(record.character)">
        The 2020 National Name Report states that Wang, Li, Zhang, Liu, and Chen together accounted for 30.8% of the registered population.
      </p>
      <p>{{ record.distributionNote }}</p>
    </section>

    <section>
      <h2>Famous people</h2>
      <ul class="people">
        <li v-for="person in record.famousPeople" :key="person.nameZh">
          <p class="name">{{ person.name }} <span>{{ person.nameZh }}</span></p>
          <p class="years">{{ person.years }}</p>
          <p>{{ person.note }}</p>
        </li>
      </ul>
    </section>

    <section>
      <h2>Forms of address</h2>
      <p>
        In a workplace, colleagues often use the surname plus a title:
        {{ record.character }}先生 for a man, {{ record.character }}女士 for a woman,
        or {{ record.character }}老师 if the person teaches. Friends more often use the given name.
        A full name is safer in writing.
      </p>
    </section>

    <section v-if="related.length">
      <h2>Related surnames</h2>
      <ul class="related">
        <li v-for="item in related" :key="item.slug">
          <NuxtLink :to="`/surnames/${item.slug}`">
            {{ item.record.character }} {{ item.record.pinyin }} · #{{ item.record.rank2020 }}
          </NuxtLink>
        </li>
      </ul>
    </section>

    <p class="back">
      <NuxtLink to="/surnames">Browse all top 100 Chinese surnames</NuxtLink>
    </p>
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
  gap: 0.45rem;
  margin-bottom: 1.1rem;
  color: #57534e;
  font-size: 0.92rem;
}

.site-nav a { color: #1c1917; }

.rank {
  margin: 0;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  font-size: 0.78rem;
  color: #57534e;
}

h1 {
  margin: 0.35rem 0 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: clamp(1.8rem, 5vw, 2.4rem);
  line-height: 1.2;
}

.han {
  font-family: "Songti SC", "Noto Serif SC", serif;
  margin-right: 0.35rem;
}

.lead, .years { color: #57534e; }

.cta-wrap { margin: 1.2rem 0 0; }

.cta {
  display: inline-flex;
  align-items: center;
  min-height: 3rem;
  padding: 0.7rem 1rem;
  background: #1c1917;
  color: #fafaf9;
  text-decoration: none;
  border-radius: 0.7rem;
  font-weight: 650;
}

section { margin-top: 1.6rem; }

h2 {
  margin: 0 0 0.55rem;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.3rem;
}

p { margin: 0.45rem 0 0; }

dl {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.7rem;
  margin: 0;
}

dt { color: #57534e; font-size: 0.8rem; }
dd { margin: 0.15rem 0 0; font-weight: 650; }

.people, .related {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}

.people li { border-top: 1px solid #e7e5e4; padding-top: 0.65rem; }
.name { margin: 0; font-weight: 650; }
.name span { font-weight: 500; margin-left: 0.3rem; }
.related a { color: #1c1917; }
.back { margin-top: 1.6rem; }

@media (max-width: 40rem) {
  main { padding-top: 1.5rem; }
  dl { grid-template-columns: 1fr; }
}
</style>
