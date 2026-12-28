<script setup lang="ts">
import { useCurrentName } from './useCurrentName'

const props = withDefaults(defineProps<{
  checkupId?: string
  exploreId?: string
  exportId?: string
}>(), {
  checkupId: 'name-checkup',
  exploreId: 'step-explore',
  exportId: 'business-card',
})

const emit = defineEmits<{
  needName: []
}>()

interface FlowStep {
  number: 1 | 2 | 3 | 4
  kicker: string
  title: string
  summary: string
  targetId: string
}

const currentName = useCurrentName()
const hasName = computed(() => Boolean(currentName.value))
const activeStep = ref(1)
const cueVisible = ref(false)

const steps = computed<FlowStep[]>(() => [
  {
    number: 1,
    kicker: 'Step 1',
    title: 'Create',
    summary: 'Generate from your English name, Guided Builder, or type a Chinese name.',
    targetId: 'step-create',
  },
  {
    number: 2,
    kicker: 'Step 2',
    title: 'Checkup',
    summary: 'Check sensitive meanings, joke homophones, and English-ear sound.',
    targetId: props.checkupId,
  },
  {
    number: 3,
    kicker: 'Step 3',
    title: 'Explore & Practice',
    summary: 'Surname rank and origin, pronunciation, meanings, and stroke order.',
    targetId: props.exploreId,
  },
  {
    number: 4,
    kicker: 'Step 4',
    title: 'Export Card',
    summary: 'Style the card, add an optional red seal, and download PNG or PDF.',
    targetId: props.exportId,
  },
])

let cueTimer: ReturnType<typeof setTimeout> | null = null
let scrollTick = false

function prefersReducedMotion(): boolean {
  return import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function scrollToId(id: string): void {
  if (!import.meta.client) return
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  })
}

function showNeedNameCue(): void {
  cueVisible.value = true
  emit('needName')
  if (cueTimer) clearTimeout(cueTimer)
  cueTimer = setTimeout(() => {
    cueVisible.value = false
  }, 2800)
}

function onStepActivate(step: FlowStep, event: Event): void {
  event.preventDefault()
  if (!hasName.value && step.number !== 1) {
    showNeedNameCue()
    activeStep.value = 1
    scrollToId('step-create')
    return
  }
  activeStep.value = step.number
  scrollToId(step.targetId)
}

function stepState(step: FlowStep): 'complete' | 'active' | 'upcoming' | 'ready' {
  if (!hasName.value) return step.number === 1 ? 'active' : 'upcoming'
  if (step.number === 1) return activeStep.value === 1 ? 'active' : 'complete'
  if (activeStep.value === step.number) return 'active'
  return 'ready'
}

function updateActiveFromScroll(): void {
  if (!import.meta.client) return
  const marker = 108
  let current = 1
  for (const step of steps.value) {
    if (!hasName.value && step.number !== 1) continue
    const el = document.getElementById(step.targetId)
    if (!el) continue
    if (el.getBoundingClientRect().top - marker <= 0) current = step.number
  }
  activeStep.value = current
}

function onScrollOrResize(): void {
  if (!import.meta.client || scrollTick) return
  scrollTick = true
  requestAnimationFrame(() => {
    updateActiveFromScroll()
    scrollTick = false
  })
}

watch(hasName, async (ready) => {
  activeStep.value = 1
  if (!import.meta.client) return
  await nextTick()
  updateActiveFromScroll()
  if (ready) cueVisible.value = false
})

onMounted(() => {
  updateActiveFromScroll()
  window.addEventListener('scroll', onScrollOrResize, { passive: true })
  window.addEventListener('resize', onScrollOrResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScrollOrResize)
  window.removeEventListener('resize', onScrollOrResize)
  if (cueTimer) clearTimeout(cueTimer)
})
</script>

<template>
  <nav class="flow" aria-label="Naming flow">
    <div class="flow-head">
      <h2>Four steps to a Chinese name</h2>
      <p>Create a name, check how it reads, explore the culture, then export a card.</p>
    </div>

    <ol class="steps">
      <li v-for="step in steps" :key="step.number">
        <a
          class="step"
          :class="stepState(step)"
          :href="!hasName && step.number !== 1 ? '#step-create' : `#${step.targetId}`"
          :aria-current="stepState(step) === 'active' ? 'step' : undefined"
          @click="onStepActivate(step, $event)"
        >
          <span class="index" aria-hidden="true">
            <span v-if="hasName && step.number === 1" class="check">✓</span>
            <span v-else>{{ step.number }}</span>
          </span>
          <span class="copy">
            <span class="kicker">{{ step.kicker }}</span>
            <span class="title">{{ step.title }}</span>
            <span class="summary">{{ step.summary }}</span>
          </span>
        </a>
      </li>
    </ol>

    <p v-if="cueVisible" class="cue" role="status">
      Create a name first. Generate one below, or type a Chinese name, then the later steps open.
    </p>
    <p v-else-if="!hasName" class="hint">
      Start with Step 1. Checkup, culture notes, and the export card appear after you have a name.
    </p>
  </nav>
</template>

<style scoped>
.flow {
  margin-top: 1.35rem;
  background: #fff;
  border: 1px solid #e7e5e4;
  border-radius: 1rem;
  padding: 1.05rem 1.05rem 1.15rem;
}

.flow-head h2 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: #1c1917;
}

.flow-head p,
.hint,
.cue {
  margin: 0.35rem 0 0;
  color: #57534e;
  font-size: 0.92rem;
}

.cue {
  color: #1c1917;
}

.steps {
  list-style: none;
  margin: 0.9rem 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.6rem;
}

.step {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.55rem;
  align-items: start;
  min-height: 100%;
  padding: 0.7rem 0.7rem 0.75rem;
  border: 1px solid #e7e5e4;
  border-radius: 0.85rem;
  background: #fafaf9;
  color: #1c1917;
  text-decoration: none;
}

.step:focus-visible {
  outline: 2px solid #1c1917;
  outline-offset: 2px;
}

.step.active {
  border-color: #1c1917;
  background: #fff;
  box-shadow: 0 1px 0 rgba(28, 25, 23, 0.04);
}

.step.complete {
  background: #fff;
}

.step.upcoming {
  color: #78716c;
  background: #fafaf9;
}

.step.ready {
  background: #fff;
}

.index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.55rem;
  height: 1.55rem;
  border-radius: 999px;
  border: 1px solid #d6d3d1;
  background: #fff;
  font-size: 0.82rem;
  font-variant-numeric: tabular-nums;
}

.step.active .index {
  border-color: #1c1917;
  background: #1c1917;
  color: #fff;
}

.step.complete .index {
  border-color: #1c1917;
  color: #1c1917;
}

.check {
  font-size: 0.85rem;
  line-height: 1;
}

.copy {
  display: grid;
  gap: 0.2rem;
  min-width: 0;
}

.kicker {
  color: #57534e;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.title {
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 0.95rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.step.upcoming .kicker,
.step.upcoming .title {
  color: #78716c;
}

.summary {
  color: #57534e;
  font-size: 0.8rem;
  line-height: 1.4;
}

.step.upcoming .summary {
  color: #a8a29e;
}

@media (max-width: 40rem) {
  .steps {
    grid-template-columns: 1fr 1fr;
  }

  .step {
    padding: 0.65rem 0.6rem 0.7rem;
  }

  .summary {
    font-size: 0.76rem;
  }
}
</style>
