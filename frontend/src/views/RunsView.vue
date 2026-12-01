<script setup lang="ts">
// Start page: runs opened in this browser (the backend has no run list yet) and "open by id".
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, apiMode, type RunDetail } from '../api'
import { recentRuns } from '../lib/recentRuns'

const router = useRouter()
const runs = ref<(RunDetail | { id: number; missing: string })[]>([])
const loading = ref(true)
const openId = ref<number | ''>('')

onMounted(async () => {
  const ids = recentRuns()
  // The mock starts with a finished demo run #1.
  if (apiMode === 'mock' && !ids.includes(1)) ids.push(1)
  runs.value = await Promise.all(
    ids.map((id) =>
      api.getRun(id).catch((e: unknown) => ({ id, missing: e instanceof Error ? e.message : String(e) })),
    ),
  )
  loading.value = false
})

function open() {
  if (openId.value !== '') router.push({ name: 'run', params: { id: openId.value } })
}
</script>

<template>
  <div class="page-head">
    <div>
      <h1>Evaluation runs</h1>
      <p class="muted">Compare open-weight models by the security of the code they generate.</p>
    </div>
    <form class="options" @submit.prevent="open">
      <input v-model.number="openId" type="number" min="1" placeholder="Run id" style="width: 110px" />
      <button class="button" type="submit" :disabled="openId === ''">Open</button>
      <RouterLink to="/runs/new" class="button primary">New run</RouterLink>
    </form>
  </div>

  <section class="card">
    <p v-if="loading" class="muted">Loading…</p>
    <p v-else-if="!runs.length" class="muted">
      No runs opened in this browser yet. <RouterLink to="/runs/new">Create the first run</RouterLink> or open one by id.
    </p>
    <table v-else>
      <thead>
        <tr><th>Run</th><th>Status</th><th>Models</th><th>Conditions</th><th class="num">Progress</th><th>Created</th></tr>
      </thead>
      <tbody>
        <tr v-for="run in runs" :key="run.id">
          <td class="mono"><RouterLink :to="`/runs/${run.id}`">#{{ run.id }}</RouterLink></td>
          <template v-if="'missing' in run">
            <td colspan="5" class="muted small">{{ run.missing }}</td>
          </template>
          <template v-else>
            <td><span class="badge" :class="run.status">{{ run.status }}</span></td>
            <td class="mono small">{{ run.models.join(', ') }}</td>
            <td class="small">{{ run.conditions.join(', ') }}</td>
            <td class="num mono">{{ run.analysis.done }} / {{ run.analysis.total }}</td>
            <td class="small muted">{{ new Date(run.created_at).toLocaleString() }}</td>
          </template>
        </tr>
      </tbody>
    </table>
  </section>
</template>
