<script setup lang="ts">
import { useRankingsRefresh } from '../../shared/analytics/trackPreference'

interface RankedItem {
  key: string
  count: number
  pinyin?: string
  slug?: string
}

interface PopularPayload {
  totalGenerations: number
  topSurnames: RankedItem[]
  topGivenNames: RankedItem[]
  topFullNames: RankedItem[]
  topStyles: RankedItem[]
  topElements: RankedItem[]
}

const EMPTY: PopularPayload = {
  totalGenerations: 0,
  topSurnames: [],
  topGivenNames: [],
  topFullNames: [],
  topStyles: [],
  topElements: [],
}

const STYLE_LABELS: Record<string, string> = {
  modern: 'Modern',
  classical: 'Classical',
  poetic: 'Poetic',
  easy: 'Easy to pronounce',
}

const ELEMENT_LABELS: Record<string, string> = {
  water: 'Water 水',
  wood: 'Wood 木',
  fire: 'Fire 火',
  earth: 'Earth 土',
  metal: 'Metal 金',
}

const refreshTick = useRankingsRefresh()
const { data, pending, refresh } = await useAsyncData(
  'popular-rankings',
  () => $fetch<PopularPayload>('/api/stats/popular'),
  { default: () => ({ ...EMPTY }) },
)

const payload = computed(() => data.value ?? EMPTY)

const hasRankedItems = computed(() => {
  return (
    payload.value.topSurnames.length > 0
    || payload.value.topGivenNames.length > 0
    || payload.value.topFullNames.length > 0
    || payload.value.topStyles.length > 0
    || payload.value.topElements.length > 0
  )
})

const showEmpty = computed(() => payload.value.totalGenerations === 0 && !hasRankedItems.value)

const surnameScroll = ref<HTMLElement | null>(null)
const namesScroll = ref<HTMLElement | null>(null)
const surnameOverflow = ref(false)
const namesOverflow = ref(false)
const surnameAtEnd = ref(true)
const namesAtEnd = ref(true)

let resizeObserver: ResizeObserver | null = null

function formatCount(count: number): string {
  return count === 1 ? '1 pick' : `${count} picks`
}

function chipLabel(kind: 'style' | 'element', key: string): string {
  if (kind === 'style') return STYLE_LABELS[key] || key
  return ELEMENT_LABELS[key] || key
}

function measureScroll(el: HTMLElement | null): { overflow: boolean, atEnd: boolean } {
  if (!el) return { overflow: false, atEnd: true }
  const overflow = el.scrollHeight - el.clientHeight > 2
  const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
  return { overflow, atEnd }
}

function syncScrollState(): void {
  const surnames = measureScroll(surnameScroll.value)
  surnameOverflow.value = surnames.overflow
  surnameAtEnd.value = surnames.atEnd
  const names = measureScroll(namesScroll.value)
  namesOverflow.value = names.overflow
  namesAtEnd.value = names.atEnd
}

function bindScrollObservers(): void {
  if (!import.meta.client) return
  resizeObserver?.disconnect()
  resizeObserver = new ResizeObserver(() => syncScrollState())
  if (surnameScroll.value) resizeObserver.observe(surnameScroll.value)
  if (namesScroll.value) resizeObserver.observe(namesScroll.value)
  syncScrollState()
}

watch(refreshTick, async (tick, previous) => {
  if (tick === previous) return
  try {
    data.value = await $fetch<PopularPayload>('/api/stats/popular', { cache: 'no-store' })
  } catch {
    await refresh()
  }
})

watch(
  () => [
    payload.value.topSurnames.length,
    payload.value.topFullNames.length,
    payload.value.topGivenNames.length,
    showEmpty.value,
  ],
  async () => {
    if (!import.meta.client) return
    await nextTick()
    bindScrollObservers()
  },
)

onMounted(() => {
  bindScrollObservers()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <section class="rankings" aria-labelledby="community-favorites-title">
    <header>
      <h2 id="community-favorites-title">Community Favorites — Popular Surnames & Names</h2>
      <p class="summary">
        Anonymous visitor picks from this site. Counts update as people generate names.
        These rankings store no personal details.
      </p>
    </header>

    <p v-if="showEmpty" class="empty">
      Live community rankings will appear here automatically as visitors generate names.
      Check back after a few names have been created.
    </p>

    <div v-else class="grid">
      <div v-if="payload.topSurnames.length" class="block">
        <h3 id="top-surnames-heading">Top surnames</h3>
        <div
          class="list-shell"
          :class="{ overflow: surnameOverflow, 'at-end': surnameAtEnd }"
        >
          <div
            ref="surnameScroll"
            class="list-scroll"
            tabindex="0"
            role="region"
            aria-labelledby="top-surnames-heading"
            @scroll="syncScrollState"
          >
            <ol>
              <li v-for="item in payload.topSurnames" :key="`surname-${item.key}`">
                <NuxtLink v-if="item.slug" :to="`/surnames/${item.slug}`" class="row">
                  <span class="han">{{ item.key }}</span>
                  <span class="meta">{{ item.pinyin || 'Surname' }}</span>
                  <span class="count">{{ formatCount(item.count) }}</span>
                </NuxtLink>
                <div v-else class="row">
                  <span class="han">{{ item.key }}</span>
                  <span class="meta">{{ item.pinyin || 'Surname' }}</span>
                  <span class="count">{{ formatCount(item.count) }}</span>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>

      <div v-if="payload.topFullNames.length || payload.topGivenNames.length" class="block">
        <h3 id="top-names-heading">Top generated names</h3>
        <div
          class="list-shell"
          :class="{ overflow: namesOverflow, 'at-end': namesAtEnd }"
        >
          <div
            ref="namesScroll"
            class="list-scroll"
            tabindex="0"
            role="region"
            aria-labelledby="top-names-heading"
            @scroll="syncScrollState"
          >
            <ol v-if="payload.topFullNames.length">
              <li v-for="item in payload.topFullNames" :key="`full-${item.key}`">
                <div class="row">
                  <span class="han">{{ item.key }}</span>
                  <span class="meta">{{ item.pinyin || 'Given name pairing' }}</span>
                  <span class="count">{{ formatCount(item.count) }}</span>
                </div>
              </li>
            </ol>
            <ul v-if="payload.topGivenNames.length" class="given">
              <li v-for="item in payload.topGivenNames" :key="`given-${item.key}`">
                <span class="han">{{ item.key }}</span>
                <span class="meta">{{ item.pinyin || 'Given name' }}</span>
                <span class="count">{{ formatCount(item.count) }}</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <div v-if="payload.topStyles.length || payload.topElements.length" class="chips-wrap">
      <div v-if="payload.topStyles.length">
        <h3>Popular styles</h3>
        <p class="chips">
          <span v-for="item in payload.topStyles" :key="`style-${item.key}`" class="chip">
            {{ chipLabel('style', item.key) }} · {{ formatCount(item.count) }}
          </span>
        </p>
      </div>
      <div v-if="payload.topElements.length">
        <h3>Popular elements</h3>
        <p class="chips">
          <span v-for="item in payload.topElements" :key="`element-${item.key}`" class="chip">
            {{ chipLabel('element', item.key) }} · {{ formatCount(item.count) }}
          </span>
        </p>
      </div>
    </div>

    <p v-if="payload.totalGenerations > 0" class="total">
      {{ payload.totalGenerations }} {{ payload.totalGenerations === 1 ? 'generation' : 'generations' }} recorded
    </p>
    <p v-else-if="pending" class="total">Loading live rankings…</p>
  </section>
</template>

<style scoped>
.rankings {
  background: #fff;
  border: 1px solid #e7e5e4;
  border-radius: 1rem;
  padding: 1.15rem 1.15rem 1.25rem;
}

h2 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.35rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.summary, .empty, .total {
  margin: 0.4rem 0 0;
  color: #57534e;
  font-size: 0.95rem;
}

.grid {
  display: grid;
  gap: 1rem;
  margin-top: 1rem;
}

h3 {
  margin: 0 0 0.55rem;
  font-size: 1rem;
}

.list-shell {
  position: relative;
}

.list-scroll {
  max-height: 16rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 0.2rem;
  scrollbar-width: thin;
  scrollbar-color: #d6d3d1 transparent;
}

.list-scroll:focus-visible {
  outline: 2px solid #1c1917;
  outline-offset: 2px;
  border-radius: 0.75rem;
}

.list-scroll::-webkit-scrollbar {
  width: 6px;
}

.list-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.list-scroll::-webkit-scrollbar-thumb {
  background: #d6d3d1;
  border-radius: 999px;
}

.list-shell.overflow:not(.at-end)::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0.45rem;
  bottom: 0;
  height: 2.4rem;
  pointer-events: none;
  background: linear-gradient(to bottom, rgba(255, 255, 255, 0), #fff 88%);
}

ol, .given {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.45rem;
}

.given { margin-top: 0.7rem; }

.row, .given li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.55rem;
  align-items: baseline;
  padding: 0.55rem 0.7rem;
  border: 1px solid #e7e5e4;
  border-radius: 0.75rem;
  background: #fafaf9;
  color: inherit;
  text-decoration: none;
}

.han {
  font-family: "Songti SC", "Noto Serif SC", serif;
  font-size: 1.25rem;
}

.meta { color: #57534e; font-size: 0.9rem; }
.count { color: #44403c; font-size: 0.85rem; font-variant-numeric: tabular-nums; }

.chips-wrap {
  display: grid;
  gap: 0.85rem;
  margin-top: 1rem;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
}

.chip {
  border: 1px solid #d6d3d1;
  border-radius: 999px;
  padding: 0.28rem 0.7rem;
  font-size: 0.85rem;
  background: #fafaf9;
}

@media (min-width: 40rem) {
  .grid { grid-template-columns: 1fr 1fr; }
}

@media (max-width: 40rem) {
  .list-scroll { max-height: 16rem; }
}
</style>
