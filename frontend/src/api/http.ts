import { type Api, ApiError, type RunCreate, type RunCreated, type RunDetail, type Task } from './types'

const BASE = '/api'

// FastAPI returns {"detail": "..."} or, for validation errors, {"detail": [{"loc": [...], "msg": "..."}]}.
function describe(detail: unknown): string {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => `${(item.loc ?? []).slice(1).join('.') || 'request'}: ${item.msg}`)
      .join('; ')
  }
  return 'unexpected error'
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, {
      ...init,
      headers: { 'content-type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new ApiError('backend is unreachable', 0)
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(describe(body?.detail) || `HTTP ${response.status}`, response.status)
  }
  return body as T
}

export const httpApi: Api = {
  listTasks: (taskSet) =>
    request<Task[]>(taskSet ? `/tasks?task_set=${encodeURIComponent(taskSet)}` : '/tasks'),
  createRun: (body: RunCreate) =>
    request<RunCreated>('/runs', { method: 'POST', body: JSON.stringify(body) }),
  getRun: (id) => request<RunDetail>(`/runs/${id}`),
}
