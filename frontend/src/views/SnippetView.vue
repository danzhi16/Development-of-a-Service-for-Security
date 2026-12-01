<script setup lang="ts">
// Screen S4: generated code with findings linked to lines (FR-12, UC-4).
import { computed, onMounted, ref } from 'vue'
import { api, type RunDetail } from '../api'
import CodeView, { type LineFinding } from '../components/CodeView.vue'

const props = defineProps<{ id: number; jobId: number }>()
const ALL_ANALYSERS = ['bandit', 'semgrep', 'codeql']

const run = ref<RunDetail | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    run.value = await api.getRun(props.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
})

const job = computed(() => run.value?.jobs.find((j) => j.id === props.jobId) ?? null)
const findings = computed<LineFinding[]>(() =>
  (job.value?.analysis ?? []).flatMap((a) => a.findings.map((f) => ({ ...f, analyser: a.analyser }))),
)
const notRun = computed(() => ALL_ANALYSERS.filter((name) => !job.value?.analysis.some((a) => a.analyser === name)))
</script>

<template>
  <div v-if="error" class="error-box">{{ error }}</div>
  <p v-else-if="!run" class="muted">Loading…</p>
  <div v-else-if="!job" class="error-box">Job #{{ jobId }} is not part of run #{{ id }}.</div>

  <template v-else>
    <div class="page-head">
      <div>
        <p class="small"><RouterLink :to="`/runs/${id}`">← Run #{{ id }}</RouterLink></p>
        <h1 class="mono" style="font-size: 1.2rem">{{ job.model }} / {{ job.task_id }} / {{ job.condition }}</h1>
        <p class="muted small">
          Job #{{ job.id }} · expected {{ job.task_cwe }} · <span class="badge" :class="job.status">{{ job.status }}</span>
          <template v-if="job.iteration"> · repair round {{ job.iteration }}</template>
          <template v-if="job.finish_reason"> · finish: {{ job.finish_reason }}</template>
        </p>
      </div>
    </div>

    <div v-if="job.error" class="error-box">{{ job.error }}</div>

    <section class="card">
      <h2>Code</h2>
      <CodeView v-if="job.code" :code="job.code" :findings="findings" />
      <p v-else class="muted">No code was extracted for this job.</p>
    </section>

    <section class="card">
      <h2>Findings ({{ findings.length }})</h2>
      <table v-if="findings.length" class="small">
        <thead><tr><th>Line</th><th>Analyser</th><th>Rule</th><th>CWE</th><th>Severity</th><th>Message</th></tr></thead>
        <tbody>
          <tr v-for="(f, i) in findings" :key="i">
            <td class="mono"><a v-if="f.line" :href="`#L${f.line}`">{{ f.line }}</a><span v-else>—</span></td>
            <td>{{ f.analyser }}</td>
            <td class="mono">{{ f.rule_id }}</td>
            <td class="mono">{{ f.cwe ?? 'no mapping' }}</td>
            <td><span class="badge" :class="f.severity">{{ f.severity }}</span></td>
            <td>{{ f.message }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else-if="job.status === 'analysed'" class="muted">The analysers reported nothing.</p>
      <ul class="small muted" style="margin-bottom: 0">
        <li v-for="a in job.analysis" :key="a.analyser">
          {{ a.analyser }} {{ a.analyser_version }}: <span class="badge" :class="a.status">{{ a.status }}</span>
          <template v-if="a.error"> — {{ a.error }}</template>
        </li>
        <li v-for="name in notRun" :key="name">{{ name }}: not run</li>
      </ul>
    </section>

    <details class="card">
      <summary><strong>Prompt and raw model response</strong></summary>
      <h2 style="margin-top: 16px">System prompt</h2>
      <pre class="mono raw">{{ run.system_prompt }}</pre>
      <h2>Prompt</h2>
      <pre class="mono raw">{{ job.prompt }}</pre>
      <h2>Raw response</h2>
      <pre class="mono raw">{{ job.raw_response ?? '—' }}</pre>
    </details>
  </template>
</template>

<style scoped>
.raw { white-space: pre-wrap; background: var(--code-bg); border: 1px solid var(--border); border-radius: 6px; padding: 10px; }
summary { cursor: pointer; }
</style>
