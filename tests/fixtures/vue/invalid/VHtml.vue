<!-- expect: vue/no-v-html -->
<script setup lang="ts">
const html = '<b>bold</b>';
</script>

<template>
  <div v-html="html" />
</template>
