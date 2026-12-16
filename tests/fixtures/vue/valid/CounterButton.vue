<script setup lang="ts">
import { ref } from 'vue';

const props = defineProps<{ label: string }>();
const count = ref(0);

function increment(): void {
  count.value += 1;
}
</script>

<template>
  <button
    type="button"
    @click="increment"
  >
    {{ props.label }}: {{ count }}
  </button>
</template>
