<script setup lang="ts">
// Task catalogue (FR-02, GET /tasks).
import { onMounted, ref } from 'vue'
import { api, type Task } from '../api'

const tasks = ref<Task[]>([])
const error = ref<string | null>(null)
const expanded = ref<string | null>(null)

onMounted(async () => {
  try {
    tasks.value = await api.listTasks()
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  }
})
</script>

<template>
  <div class="page-head">
    <div>
      <h1>Tasks</h1>
      <p class="muted">Prompts sent to the models. Each task targets one CWE.</p>
    </div>
  </div>
  <div v-if="error" class="error-box">{{ error }}</div>
  <section v-else class="card">
    <table>
      <thead><tr><th>Task</th><th>Set</th><th>Source</th><th>CWE</th><th>Prompt type</th></tr></thead>
      <tbody>
        <template v-for="task in tasks" :key="task.task_set + task.task_id">
          <tr class="selectable" @click="expanded = expanded === task.task_id ? null : task.task_id">
            <td class="mono">{{ task.task_id }}</td>
            <td class="mono small">{{ task.task_set }}</td>
            <td>{{ task.source }}</td>
            <td class="mono">{{ task.cwe }}</td>
            <td class="small">{{ task.prompt_type }}</td>
          </tr>
          <tr v-if="expanded === task.task_id">
            <td colspan="5"><pre class="mono prompt">{{ task.prompt }}</pre></td>
          </tr>
        </template>
      </tbody>
    </table>
  </section>
</template>

<style scoped>
.prompt { white-space: pre-wrap; margin: 0; background: var(--code-bg); padding: 10px; border-radius: 6px; }
</style>
