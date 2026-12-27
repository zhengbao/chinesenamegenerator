<script setup lang="ts">
defineProps<{
  title: string
  summary?: string
}>()
</script>

<template>
  <section class="card">
    <header>
      <h2>{{ title }}</h2>
      <p v-if="summary" class="summary">{{ summary }}</p>
    </header>
    <div class="body">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.card {
  background: #fff;
  border: 1px solid #e7e5e4;
  border-radius: 1rem;
  padding: 1.15rem 1.15rem 1.25rem;
  box-shadow: 0 1px 0 rgba(28, 25, 23, 0.03);
}

h2 {
  margin: 0;
  font-family: Georgia, "Iowan Old Style", Palatino, serif;
  font-size: 1.35rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}

.summary {
  margin: 0.35rem 0 0;
  color: #57534e;
  font-size: 0.95rem;
}

.body {
  margin-top: 1rem;
}
</style>
