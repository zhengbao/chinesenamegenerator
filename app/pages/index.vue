<script setup lang="ts">
const englishName = ref('')

useSeoMeta({
  title: 'Chinese Name Generator',
  description: 'Generate a Chinese name from an English name. Enter your name and create a Chinese name.',
  ogTitle: 'Chinese Name Generator',
  ogDescription: 'Generate a Chinese name from an English name. Enter your name and create a Chinese name.',
  ogUrl: 'https://chinesenamegenerator.app/',
})

function onGenerate(): void {
  // Placeholder. A server route will generate the name later.
}
</script>

<template>
  <main>
    <h1>Chinese Name Generator</h1>
    <p class="subtitle">Turn an English name into a Chinese name.</p>
    <form @submit.prevent="onGenerate">
      <label for="english-name">English name</label>
      <input
        id="english-name"
        v-model="englishName"
        name="englishName"
        type="text"
        autocomplete="name"
        enterkeyhint="go"
        placeholder="e.g. Alex Morgan"
        required
      >
      <button type="submit">Generate</button>
    </form>
  </main>
</template>

<style scoped>
main {
  width: min(100%, 28rem);
  margin: 0 auto;
  padding: 4.5rem 1.25rem 3rem;
}

h1 {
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

form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 2rem;
}

label {
  font-size: 0.875rem;
  font-weight: 600;
}

input {
  width: 100%;
  min-height: 3rem;
  padding: 0.75rem 0.9rem;
  border: 1px solid #d6d3d1;
  border-radius: 0.6rem;
  background: #fff;
  color: inherit;
  font: inherit;
  font-size: 1rem;
}

input:focus {
  outline: 2px solid #1c1917;
  outline-offset: 1px;
}

button {
  min-height: 3rem;
  margin-top: 0.5rem;
  border: 0;
  border-radius: 0.6rem;
  background: #1c1917;
  color: #fafaf9;
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  background: #292524;
}

button:focus-visible {
  outline: 2px solid #1c1917;
  outline-offset: 2px;
}

@media (max-width: 40rem) {
  main {
    padding-top: 3rem;
  }
}
</style>
