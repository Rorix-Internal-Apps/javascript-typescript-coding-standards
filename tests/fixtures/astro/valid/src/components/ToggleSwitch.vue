<script setup lang="ts">
import { ref } from 'vue';

const on = ref(false);
</script>

<template>
  <button
    type="button"
    @click="on = !on"
  >
    {{ on ? 'On' : 'Off' }}
  </button>
</template>
