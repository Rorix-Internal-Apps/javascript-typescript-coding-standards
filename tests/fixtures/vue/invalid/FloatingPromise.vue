<!-- expect: @typescript-eslint/no-floating-promises, @stylistic/quotes -->
<script setup lang="ts">
async function load(): Promise<void> {
  await Promise.resolve();
}

load();
const title = "Hello";
</script>

<template>
  <h1>{{ title }}</h1>
</template>
