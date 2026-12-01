<script setup lang="ts">
// Screen S1: create an evaluation run (FR-01, UC-1).
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, type Task } from '../api'
import { rememberRun } from '../lib/recentRuns'

// What the backend accepts today; the rest is shown disabled so the target layout stays visible.
const CONDITIONS = [
  { id: 'baseline', label: 'Baseline', supported: true },
  { id: 'security_prefix', label: 'Security prefix', supported: true },
  { id: 'analyser_repair', label: 'Analyser repair (max 3 rounds)', supported: false },
]
const ANALYSERS = [
  { id: 'bandit', label: 'Bandit', supported: true },
  { id: 'semgrep', label: 'Semgrep', supported: false },
  { id: 'codeql', label: 'CodeQL', supported: false },
]

const router = useRouter()
const tasks = ref<Task[]>([])
const loadError = ref<string | null>(null)

const models = ref<string[]>(['gemma-4-31b-it', 'deepseek-v4-flash', 'kimi-k2.6'])
const newModel = ref('')
const taskSet = ref('')
const conditions = ref<string[]>(['baseline', 'security_prefix'])
const analysers = ref<string[]>(['bandit'])
const showAdvanced = ref(false)
const temperature = ref(0)
const maxTokens = ref(8000)
const seed = ref<number | ''>('')

const submitting = ref(false)
const submitError = ref<string | null>(null)

const taskSets = computed(() => {
  const counts = new Map<string, number>()
  for (const task of tasks.value) counts.set(task.task_set, (counts.get(task.task_set) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count }))
})
const taskCount = computed(() => taskSets.value.find((set) => set.name === taskSet.value)?.count ?? 0)
const totalJobs = computed(() => models.value.length * taskCount.value * conditions.value.length)
const canSubmit = computed(() => totalJobs.value > 0 && !submitting.value)

onMounted(async () => {
  try {
    tasks.value = await api.listTasks()
    taskSet.value = taskSets.value[0]?.name ?? ''
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  }
})

function addModel() {
  const name = newModel.value.trim()
  if (name && !models.value.includes(name)) models.value.push(name)
  newModel.value = ''
}

function removeModel(name: string) {
  models.value = models.value.filter((model) => model !== name)
}

async function submit() {
  submitting.value = true
  submitError.value = null
  try {
    const created = await api.createRun({
      models: models.value,
      task_set: taskSet.value,
      conditions: conditions.value,
      analysers: analysers.value,
      temperature: temperature.value,
      max_tokens: maxTokens.value,
      seed: seed.value === '' ? null : seed.value,
    })
    rememberRun(created.id)
    router.push({ name: 'run', params: { id: created.id } })
  } catch (e) {
    submitError.value = e instanceof Error ? e.message : String(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>New evaluation run</h1>
      <p class="muted">Each selected model answers every task under every condition; the code is then scanned.</p>
    </div>
  </div>

  <div v-if="loadError" class="error-box">Could not load task sets: {{ loadError }}</div>

  <form class="card" @submit.prevent="submit">
    <div class="field">
      <span class="label">Models</span>
      <div class="options">
        <span v-for="model in models" :key="model" class="chip mono">
          {{ model }}
          <button type="button" :aria-label="`Remove ${model}`" @click="removeModel(model)">×</button>
        </span>
        <input
          v-model="newModel" type="text" placeholder="model name on the LLM server" class="mono"
          @keydown.enter.prevent="addModel"
        />
        <button type="button" class="button small" :disabled="!newModel.trim()" @click="addModel">+ Add</button>
      </div>
    </div>

    <div class="field">
      <span class="label">Task set</span>
      <div class="options">
        <label v-for="set in taskSets" :key="set.name">
          <input v-model="taskSet" type="radio" :value="set.name" />
          <span class="mono">{{ set.name }}</span> <span class="muted">({{ set.count }} tasks)</span>
        </label>
        <label class="disabled" title="FR-03, not implemented in the backend yet">
          <input type="radio" disabled /> Upload JSONL <span class="small">(coming soon)</span>
        </label>
      </div>
    </div>

    <div class="field">
      <span class="label">Conditions</span>
      <div class="options">
        <label v-for="c in CONDITIONS" :key="c.id" :class="{ disabled: !c.supported }">
          <input v-model="conditions" type="checkbox" :value="c.id" :disabled="!c.supported" />
          {{ c.label }} <span v-if="!c.supported" class="small">(coming soon)</span>
        </label>
      </div>
    </div>

    <div class="field">
      <span class="label">Analysers</span>
      <div class="options">
        <label v-for="a in ANALYSERS" :key="a.id" :class="{ disabled: !a.supported }">
          <input v-model="analysers" type="checkbox" :value="a.id" :disabled="!a.supported" />
          {{ a.label }} <span v-if="!a.supported" class="small">(coming soon)</span>
        </label>
      </div>
    </div>

    <div class="field">
      <span class="label">Parameters</span>
      <div>
        <button type="button" class="button small" @click="showAdvanced = !showAdvanced">
          {{ showAdvanced ? 'Hide' : 'Show' }} generation parameters
        </button>
        <div v-if="showAdvanced" class="options" style="margin-top: 10px">
          <label>Temperature <input v-model.number="temperature" type="number" min="0" max="2" step="0.1" style="width: 80px" /></label>
          <label>Max tokens <input v-model.number="maxTokens" type="number" min="1" max="100000" style="width: 100px" /></label>
          <label>Seed <input v-model.number="seed" type="number" min="0" placeholder="none" style="width: 100px" /></label>
        </div>
      </div>
    </div>

    <div class="page-head" style="margin-top: 16px">
      <span>
        Jobs: <strong>{{ models.length }}</strong> models × <strong>{{ taskCount }}</strong> tasks ×
        <strong>{{ conditions.length }}</strong> conditions = <strong>{{ totalJobs }}</strong>
      </span>
      <div class="options">
        <RouterLink to="/" class="button">Cancel</RouterLink>
        <button type="submit" class="button primary" :disabled="!canSubmit">
          {{ submitting ? 'Starting…' : 'Start run' }}
        </button>
      </div>
    </div>
    <div v-if="submitError" class="error-box" style="margin-top: 12px">{{ submitError }}</div>
  </form>
</template>
