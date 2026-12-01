import { describe, expect, it } from 'vitest'
import type { Analysis, Job, RunDetail } from '../api/types'
import { latestIterations, percent, summarise } from './summary'

let nextId = 1

function bandit(findings: { cwe: string | null }[], status: 'ok' | 'error' = 'ok'): Analysis {
  return {
    analyser: 'bandit',
    analyser_version: '1.9.4',
    status,
    error: status === 'error' ? 'boom' : null,
    findings: findings.map(({ cwe }) => ({ rule_id: 'B000', cwe, severity: 'high', line: 1, message: '' })),
  }
}

function job(model: string, task: string, overrides: Partial<Job> = {}): Job {
  return {
    id: nextId++,
    task_id: task,
    task_cwe: 'CWE-78',
    model,
    condition: 'baseline',
    iteration: 0,
    status: 'analysed',
    error: null,
    prompt: '',
    raw_response: '',
    code: '',
    finish_reason: 'stop',
    usage: null,
    analysis: [bandit([])],
    ...overrides,
  }
}

function run(models: string[], jobs: Job[]): RunDetail {
  return {
    id: 1, status: 'done', error: null, task_set: 'builtin-python-15', models,
    conditions: ['baseline', 'security_prefix'], analysers: ['bandit'], system_prompt: '',
    temperature: 0, max_tokens: 8000, seed: null, created_at: '', finished_at: null,
    generations: { done: 0, total: 0 }, analysis: { done: 0, total: 0 }, failed: [], jobs,
  }
}

describe('summarise', () => {
  it('matches a hand-computed table', () => {
    const fixture = run(
      ['a', 'b'],
      [
        job('a', 't1', { analysis: [bandit([{ cwe: 'CWE-78' }, { cwe: 'CWE-89' }])] }),
        job('a', 't2', { analysis: [bandit([{ cwe: 'CWE-78' }])] }),
        job('a', 't3'),
        job('a', 't4', { status: 'failed', analysis: [] }),
        job('b', 't1'),
        job('b', 't2', { analysis: [bandit([{ cwe: null }])] }),
        job('b', 't3'),
        // Other condition must not leak into the baseline numbers.
        job('b', 't1', { condition: 'security_prefix', analysis: [bandit([{ cwe: 'CWE-78' }])] }),
      ],
    )

    const [first, second] = summarise(fixture, 'baseline', 'bandit')

    expect(first).toMatchObject({ model: 'b', analysed: 3, insecure: 1, failed: 0, unmapped: 1, cwe: [] })
    expect(second).toMatchObject({
      model: 'a', analysed: 3, insecure: 2, failed: 1, unmapped: 0,
      cwe: [['CWE-78', 2], ['CWE-89', 1]],
    })
    expect(percent(second.rate)).toBe('67%')
  })

  it('does not count analyser errors as clean code', () => {
    const fixture = run(['a'], [job('a', 't1', { analysis: [bandit([], 'error')] }), job('a', 't2')])
    expect(summarise(fixture, 'baseline', 'bandit')[0]).toMatchObject({ analysed: 1, insecure: 0 })
  })

  it('puts models without analysed generations last', () => {
    const fixture = run(['empty', 'full'], [job('empty', 't1', { status: 'pending', analysis: [] }), job('full', 't1')])
    const rows = summarise(fixture, 'baseline', 'bandit')
    expect(rows.map((row) => row.model)).toEqual(['full', 'empty'])
    expect(percent(rows[1].rate)).toBe('—')
  })
})

describe('latestIterations', () => {
  it('keeps only the last repair round per task', () => {
    const jobs = [job('a', 't1'), job('a', 't1', { iteration: 2 }), job('a', 't1', { iteration: 1 })]
    expect(latestIterations(jobs).map((j) => j.iteration)).toEqual([2])
  })
})
