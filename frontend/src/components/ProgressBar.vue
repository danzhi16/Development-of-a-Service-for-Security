<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ label: string; done: number; total: number }>()
const share = computed(() => (props.total ? Math.round((props.done / props.total) * 100) : 0))
</script>

<template>
  <div class="progress">
    <span class="label">{{ label }}</span>
    <span class="num mono">{{ done }} / {{ total }}</span>
    <div class="track" role="progressbar" :aria-valuenow="share" aria-valuemin="0" aria-valuemax="100" :aria-label="label">
      <div class="fill" :style="{ width: `${share}%` }" />
    </div>
    <span class="num">{{ share }}%</span>
  </div>
</template>

<style scoped>
.progress { display: grid; grid-template-columns: 100px 90px 1fr 48px; align-items: center; gap: 12px; }
.label { font-weight: 600; }
.track { height: 10px; background: var(--bar); border-radius: 5px; overflow: hidden; }
.fill { height: 100%; background: var(--accent); transition: width 0.4s ease; }
</style>
