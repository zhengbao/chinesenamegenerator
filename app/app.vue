<script setup lang="ts">
import VisitorFeedback from './features/visitor-feedback/VisitorFeedback.vue'
</script>

<template>
  <NuxtRouteAnnouncer />
  <NuxtPage />
  <footer class="site-feedback">
    <VisitorFeedback />
  </footer>
</template>

<style>
*,
*::before,
*::after {
  box-sizing: border-box;
}

html,
body {
  margin: 0;
  min-height: 100%;
}

body {
  font-family: "Segoe UI", system-ui, sans-serif;
  color: #1c1917;
  background: #f6f3ee;
  line-height: 1.5;
}

@media (prefers-reduced-motion: no-preference) {
  html {
    scroll-behavior: smooth;
  }
}

.site-feedback {
  width: min(100%, 46rem);
  margin: 0 auto;
  padding: 0 1.1rem 2rem;
  color: #57534e;
  font-size: 0.92rem;
}
</style>
