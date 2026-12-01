import { httpApi } from './http'
import { createMockApi } from './mock'
import type { Api } from './types'

// `npm run dev` uses the mock; `npm run dev:real` (VITE_API_MODE=real) talks to the backend.
export const apiMode: 'mock' | 'real' = import.meta.env.VITE_API_MODE === 'real' ? 'real' : 'mock'

export const api: Api = apiMode === 'real' ? httpApi : createMockApi()

export * from './types'
