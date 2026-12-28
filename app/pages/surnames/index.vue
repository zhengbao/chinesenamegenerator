<script setup lang="ts">
import { listTopSurnames } from '../../shared/surnames/lookup'
import { asciiSurnamePinyin, surnameSlug } from '../../shared/surnames/slugs'
import { OG_IMAGE_URL, SITE_NAME, SITE_URL } from '../../shared/seo/site'
import { stripPinyinTone } from '../../shared/name/phonetics'

const query = ref('')
const surnames = listTopSurnames().map((record) => ({
  ...record,
  slug: surnameSlug(record.character) || '',
}))

const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) return surnames
  const plainNeedle = asciiSurnamePinyin(needle) || stripPinyinTone(needle)
  return surnames.filter((item) =>
    item.character.includes(needle)
    || item.pinyin.toLowerCase().includes(needle)
    || asciiSurnamePinyin(item.pinyin).includes(plainNeedle)
    || String(item.rank2020).includes(needle)
    || (item.provinceWithMost || '').toLowerCase().includes(needle)
    || item.literalMeaning.toLowerCase().includes(needle),
  )
})

const title = 'Top 100 Chinese Surnames — Official 2020 Ranking, Meanings & Origins'
const description = 'Browse the 100 most common Chinese surnames from the Ministry of Public Security 2020 National Name Report, with pinyin, leading province, and a short meaning for each family name.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  ogUrl: `${SITE_URL}/surnames`,
  ogImage: OG_IMAGE_URL,
  ogType: 'website',
  ogSiteName: SITE_NAME,
  twitterCard: 'summary_large_image',
  twitterTitle: title,
  twitterDescription: description,
  twitterImage: OG_IMAGE_URL,
})

useHead({
  link: [{ rel: 'canonical', href: `${SITE_URL}/surnames` }],
  script: [
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        url: `${SITE_URL}/surnames`,
        description,
        isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${SITE_URL}/` },
      }),
    },
    {
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'Surnames', item: `${SITE_URL}/surnames` },
        ],
      }),
    },
  ],
})
</script>

<template>
  <main>
    <nav class="site-nav" aria-label="Breadcrumb">
      <NuxtLink to="/">Home</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>Surnames</span>
    </nav>

    <header>
      <h1>Top 100 Chinese surnames</h1>
      <p class="lead">
        Official 2020 ranks from the Ministry of Public Security National Name Report,
        with pinyin, the 2021 leading province, and a short meaning for each surname.
      </p>
    </header>

    <label class="search">
      <span>Search surnames</span>
      <input v-model="query" type="search" placeholder="Rank, character, pinyin, or province">
    </label>

    <ol class="list">
      <li v-for="item in filtered" :key="item.character">
        <NuxtLink :to="`/surnames/${item.slug}`">
          <span class="rank">#{{ item.rank2020 }}</span>
          <span class="han">{{ item.character }}</span>
          <span class="meta">
            <strong>{{ item.pinyin }}</strong>
            <span>{{ item.provinceWithMost || '—' }} · {{ item.literalMeaning }}</span>
          </span>
        </NuxtLink>
      </li>
    </ol>
    <p v-if="!filtered.length" class="empty">No surname matches that search.</p>
  </main>
</template>

<style scoped>
main {
  width: min(100%, 52rem);
  margin: 0 auto;
  padding: 2.5rem 1.1rem 3rem;
}

.site-nav {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1.1rem;
  color: #57534e;
  font-size: 0.92rem;
}

.site-nav a { color: #1c1917; }

h1 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: clamp(1.8rem, 5vw, 2.4rem);
}

.lead, .empty { color: #57534e; }

.search {
  display: grid;
  gap: 0.35rem;
  margin: 1.2rem 0;
  font-weight: 600;
  font-size: 0.9rem;
}

input {
  min-height: 3rem;
  padding: 0.7rem 0.85rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  font: inherit;
  background: #fff;
}

.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}

.list a {
  display: grid;
  grid-template-columns: 3.2rem 2.4rem 1fr;
  gap: 0.6rem;
  align-items: center;
  padding: 0.7rem 0.8rem;
  background: #fff;
  border: 1px solid #e7e5e4;
  border-radius: 0.75rem;
  color: inherit;
  text-decoration: none;
}

.rank { color: #57534e; font-variant-numeric: tabular-nums; }
.han { font-family: "Songti SC", "Noto Serif SC", serif; font-size: 1.45rem; }
.meta { display: grid; }
.meta span { color: #57534e; font-size: 0.9rem; }

@media (max-width: 40rem) {
  main { padding-top: 1.5rem; }
  .list a { grid-template-columns: 2.6rem 2rem 1fr; }
}
</style>
