import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { api, type RunDetail } from '../api'

const POLL_MS = 2000

/** Loads a run and polls it while it is queued or running (FR-15, screen S2). */
export function useRun(id: Ref<number>) {
  const run = ref<RunDetail | null>(null)
  const error = ref<string | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  let generation = 0

  async function load(token: number) {
    try {
      const value = await api.getRun(id.value)
      if (token !== generation) return
      run.value = value
      error.value = null
      if (value.status === 'queued' || value.status === 'running') {
        timer = setTimeout(() => load(token), POLL_MS)
      }
    } catch (e) {
      if (token !== generation) return
      error.value = e instanceof Error ? e.message : String(e)
      // Keep polling through short backend outages if we already have data.
      if (run.value && (run.value.status === 'queued' || run.value.status === 'running')) {
        timer = setTimeout(() => load(token), POLL_MS * 2)
      }
    }
  }

  function start() {
    clearTimeout(timer)
    generation++
    run.value = null
    error.value = null
    load(generation)
  }

  watch(id, start, { immediate: true })
  onBeforeUnmount(() => {
    clearTimeout(timer)
    generation++
  })

  return { run, error }
}
