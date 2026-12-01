// Mirrors the backend response models (backend/app/run_view.py, routers/runs.py, routers/tasks.py).

export interface Task {
  task_set: string
  task_id: string
  source: string
  source_id: string
  cwe: string
  prompt_type: string
  prompt: string
}

export interface RunCreate {
  models: string[]
  task_set: string
  conditions: string[]
  analysers: string[]
  temperature?: number
  max_tokens?: number
  seed?: number | null
}

export interface RunCreated {
  id: number
  status: RunStatus
  total_jobs: number
}

export type RunStatus = 'queued' | 'running' | 'done' | 'failed'
export type GenerationStatus = 'pending' | 'generated' | 'analysed' | 'failed'

export interface Finding {
  rule_id: string
  cwe: string | null
  severity: string
  line: number | null
  message: string
}

export interface Analysis {
  analyser: string
  analyser_version: string
  status: 'ok' | 'error'
  error: string | null
  findings: Finding[]
}

export interface Job {
  id: number
  task_id: string
  task_cwe: string
  model: string
  condition: string
  iteration: number
  status: GenerationStatus
  error: string | null
  prompt: string
  raw_response: string | null
  code: string | null
  finish_reason: string | null
  usage: Record<string, unknown> | null
  analysis: Analysis[]
}

export interface Counter {
  done: number
  total: number
}

export interface RunDetail {
  id: number
  status: RunStatus
  error: string | null
  task_set: string
  models: string[]
  conditions: string[]
  analysers: string[]
  system_prompt: string
  temperature: number
  max_tokens: number
  seed: number | null
  created_at: string
  finished_at: string | null
  generations: Counter
  analysis: Counter
  failed: { job_id: number; error: string | null }[]
  jobs: Job[]
}

export interface Api {
  listTasks(taskSet?: string): Promise<Task[]>
  createRun(request: RunCreate): Promise<RunCreated>
  getRun(id: number): Promise<RunDetail>
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}
