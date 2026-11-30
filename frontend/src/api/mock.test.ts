import { describe, expect, it, vi } from 'vitest'
import { toCsv } from '../lib/exportRun'
import { createMockApi } from './mock'

describe('mock API', () => {
  it('creates a run whose jobs finish over time', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    let clock = 1_000_000_000
    const api = createMockApi(() => clock)
    const call = <T>(promise: Promise<T>) => (vi.runAllTimersAsync(), promise)

    const created = await call(
      api.createRun({ models: ['m1', 'm2'], task_set: 'builtin-python-15', conditions: ['baseline'], analysers: ['bandit'] }),
    )
    expect(created).toMatchObject({ status: 'queued', total_jobs: 30 })

    const queued = await call(api.getRun(created.id))
    expect(queued.status).toBe('queued')
    expect(queued.generations).toEqual({ done: 0, total: 30 })

    clock += 60_000
    const done = await call(api.getRun(created.id))
    expect(done.status).toBe('done')
    expect(done.analysis.done).toBe(30)
    for (const job of done.jobs.filter((j) => j.status === 'analysed')) {
      expect(job.analysis.map((a) => a.analyser)).toEqual(['bandit'])
    }
    vi.useRealTimers()
  })

  it('rejects what the backend does not support yet', async () => {
    const api = createMockApi()
    await expect(
      api.createRun({ models: ['m'], task_set: 'builtin-python-15', conditions: ['analyser_repair'], analysers: ['bandit'] }),
    ).rejects.toMatchObject({ status: 422 })
    await expect(api.getRun(999)).rejects.toMatchObject({ status: 404 })
  })
})

describe('toCsv', () => {
  it('writes one row per generation and analyser and quotes special characters', async () => {
    const api = createMockApi()
    const run = await api.getRun(1)
    const lines = toCsv(run).trimEnd().split('\r\n')
    expect(lines).toHaveLength(run.jobs.reduce((n, job) => n + Math.max(1, job.analysis.length), 0) + 1)
    expect(lines[0].split(',')).toContain('cwes')

    run.jobs[0].error = 'a, "quoted"\nvalue'
    expect(toCsv(run)).toContain('"a, ""quoted""\nvalue"')
  })
})
