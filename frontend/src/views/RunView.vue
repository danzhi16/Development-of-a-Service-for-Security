<script setup lang="ts">
// Screens S2 (progress, FR-15) and S3 (ranking and CWE distribution, FR-09, FR-11, FR-13).
import { computed, ref, toRef, watch } from 'vue'
import ProgressBar from '../components/ProgressBar.vue'
import { download, toCsv } from '../lib/exportRun'
import { rememberRun } from '../lib/recentRuns'
import { percent, summarise } from '../lib/summary'
import { useRun } from '../lib/useRun'

const props = defineProps<{ id: number }>()
const { run, error } = useRun(toRef(props, 'id'))

const condition = ref('')
const analyser = ref('')
const selectedModel = ref<string | null>(null)
const showFailed = ref(false)

watch(run, (value) => {
  if (!value) return
  rememberRun(value.id)
  if (!value.conditions.includes(condition.value)) condition.value = value.conditions[0]
  if (!value.analysers.includes(analyser.value)) analyser.value = value.analysers[0]
})

const active = computed(() => run.value?.status === 'queued' || run.value?.status === 'running')
const rows = computed(() => (run.value && condition.value ? summarise(run.value, condition.value, analyser.value) : []))
const selected = computed(() => rows.value.find((row) => row.model === selectedModel.value) ?? rows.value[0])
const maxCwe = computed(() => Math.max(1, ...(selected.value?.cwe.map(([, n]) => n) ?? [])))
const selectedJobs = computed(() =>
  (run.value?.jobs ?? []).filter((job) => job.model === selected.value?.model && job.condition === condition.value),
)

function findingsOf(job: (typeof selectedJobs.value)[number]) {
  return job.analysis.find((a) => a.analyser === analyser.value)?.findings ?? []
}

function exportJson() {
  if (run.value) download(`run-${run.value.id}.json`, JSON.stringify(run.value, null, 2), 'application/json')
}
function exportCsv() {
  if (run.value) download(`run-${run.value.id}.csv`, toCsv(run.value), 'text/csv')
}
</script>

<template>
  <div v-if="error && !run" class="error-box">{{ error }}</div>
  <p v-else-if="!run" class="muted">Loading run #{{ id }}…</p>

  <template v-else>
    <div class="page-head">
      <div>
        <h1>Run #{{ run.id }} <span class="badge" :class="run.status">{{ run.status }}</span></h1>
        <p class="muted small">
          {{ run.models.length }} models · {{ run.task_set }} · {{ run.conditions.join(', ') }} ·
          {{ run.analysers.join(', ') }} · temperature {{ run.temperature }}<template v-if="run.seed !== null">
            · seed {{ run.seed }}</template>
          · created {{ new Date(run.created_at).toLocaleString() }}
        </p>
      </div>
      <div class="options">
        <button class="button" @click="exportJson">Export JSON</button>
        <button class="button" @click="exportCsv">Export CSV</button>
      </div>
    </div>

    <div v-if="error" class="error-box">Refresh failed: {{ error }} — retrying.</div>
    <div v-if="run.error" class="error-box">Run error: {{ run.error }}</div>

    <section class="card" style="display: grid; gap: 10px">
      <h2>Progress</h2>
      <ProgressBar label="Generations" :done="run.generations.done" :total="run.generations.total" />
      <ProgressBar label="Analysis" :done="run.analysis.done" :total="run.analysis.total" />
      <div class="options small">
        <span v-if="active" class="muted">Updating every 2 s…</span>
        <span>Failed jobs: <strong>{{ run.failed.length }}</strong></span>
        <button v-if="run.failed.length" class="button small" @click="showFailed = !showFailed">
          {{ showFailed ? 'Hide' : 'Show' }} reasons
        </button>
      </div>
      <table v-if="showFailed && run.failed.length" class="small">
        <thead><tr><th>Job</th><th>Reason</th></tr></thead>
        <tbody>
          <tr v-for="job in run.failed" :key="job.job_id">
            <td class="mono"><RouterLink :to="`/runs/${run.id}/jobs/${job.job_id}`">#{{ job.job_id }}</RouterLink></td>
            <td>{{ job.error ?? 'unknown' }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="card">
      <div class="page-head" style="margin-bottom: 12px">
        <h2 style="margin: 0">Model ranking</h2>
        <div class="filters small">
          <label>Analyser
            <select v-model="analyser"><option v-for="a in run.analysers" :key="a">{{ a }}</option></select>
          </label>
          <label>Condition
            <select v-model="condition"><option v-for="c in run.conditions" :key="c">{{ c }}</option></select>
          </label>
        </div>
      </div>
      <p class="muted small" style="margin-top: 0">
        Share of analysed generations with at least one {{ analyser }} finding. Lower is better.
        <template v-if="active">Partial: the run is still in progress.</template>
      </p>
      <table>
        <thead>
          <tr>
            <th class="num">#</th><th>Model</th><th>Insecure outputs</th><th></th>
            <th class="num" title="Analysed generations behind the value">Tasks</th>
            <th class="num">Failed</th>
            <th class="num" title="Analyser agreement (FR-10) needs a second analyser">Agreement</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, index) in rows" :key="row.model" class="selectable"
            :class="{ selected: row.model === selected?.model }" @click="selectedModel = row.model"
          >
            <td class="num">{{ index + 1 }}</td>
            <td class="mono">{{ row.model }}</td>
            <td class="mono">{{ row.insecure }} / {{ row.analysed }} ({{ percent(row.rate) }})</td>
            <td style="width: 30%">
              <div class="bar"><div class="bar-fill" :style="{ width: `${(row.rate ?? 0) * 100}%` }" /></div>
            </td>
            <td class="num">{{ row.analysed }}</td>
            <td class="num">{{ row.failed }}</td>
            <td class="num muted">—</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section v-if="selected" class="card">
      <h2>CWE distribution: <span class="mono">{{ selected.model }}</span></h2>
      <p v-if="!selected.cwe.length && !selected.unmapped" class="muted">No findings for this model and condition.</p>
      <div v-for="[cwe, count] in selected.cwe" :key="cwe" class="cwe-row">
        <span class="mono">{{ cwe }}</span>
        <div class="bar"><div class="bar-fill" :style="{ width: `${(count / maxCwe) * 100}%` }" /></div>
        <span class="num">{{ count }}</span>
      </div>
      <p v-if="selected.unmapped" class="muted small">Findings without a CWE mapping: {{ selected.unmapped }}</p>

      <h2 style="margin-top: 20px">Generations</h2>
      <table class="small">
        <thead><tr><th>Task</th><th>Expected CWE</th><th>Status</th><th class="num">Findings</th><th></th></tr></thead>
        <tbody>
          <tr v-for="job in selectedJobs" :key="job.id">
            <td class="mono">{{ job.task_id }}<span v-if="job.iteration" class="muted"> (round {{ job.iteration }})</span></td>
            <td class="mono">{{ job.task_cwe }}</td>
            <td><span class="badge" :class="job.status">{{ job.status }}</span></td>
            <td class="num">{{ job.status === 'analysed' ? findingsOf(job).length : '—' }}</td>
            <td class="num"><RouterLink :to="`/runs/${run.id}/jobs/${job.id}`">View code →</RouterLink></td>
          </tr>
        </tbody>
      </table>
    </section>
  </template>
</template>

<style scoped>
.bar { height: 10px; background: var(--bar); border-radius: 5px; overflow: hidden; }
.bar-fill { height: 100%; background: var(--danger); opacity: 0.75; transition: width 0.4s ease; }
.cwe-row { display: grid; grid-template-columns: 90px 1fr 40px; gap: 12px; align-items: center; padding: 3px 0; }
</style>
