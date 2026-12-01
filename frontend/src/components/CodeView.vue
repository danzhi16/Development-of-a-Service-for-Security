<script setup lang="ts">
import { computed } from 'vue'
import type { Finding } from '../api/types'

export interface LineFinding extends Finding {
  analyser: string
}

const props = defineProps<{ code: string; findings: LineFinding[] }>()

const lines = computed(() => {
  const text = props.code.replace(/\n$/, '')
  return text.split('\n').map((content, index) => ({
    number: index + 1,
    content,
    findings: props.findings.filter((finding) => finding.line === index + 1),
  }))
})
</script>

<template>
  <div class="code mono">
    <div v-for="line in lines" :key="line.number" class="line" :class="{ hit: line.findings.length }" :id="`L${line.number}`">
      <span class="gutter">{{ line.number }}</span>
      <span class="marker">{{ line.findings.length ? '!' : '' }}</span>
      <pre class="content">{{ line.content || ' ' }}</pre>
      <span v-for="(finding, i) in line.findings" :key="i" class="note">
        ← {{ finding.cwe ?? 'no CWE' }} · {{ finding.analyser }} {{ finding.rule_id }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.code { background: var(--code-bg); border: 1px solid var(--border); border-radius: 6px; padding: 8px 0; overflow-x: auto; }
.line { display: flex; align-items: baseline; gap: 8px; padding: 0 12px; min-height: 1.5em; }
.line.hit { background: var(--hit-bg); }
.gutter { width: 2.5em; text-align: right; color: var(--muted); user-select: none; flex: none; }
.marker { width: 1em; color: var(--danger); font-weight: 700; flex: none; }
.content { margin: 0; white-space: pre; flex: none; }
.note { color: var(--danger); font-size: 0.85em; white-space: nowrap; padding-left: 16px; }
</style>
