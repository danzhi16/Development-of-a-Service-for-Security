// Ranking metrics (FR-09, FR-11) computed from GET /runs/{id}, until the backend has a summary endpoint.
import type { Job, RunDetail } from '../api/types'

export interface ModelSummary {
  model: string
  /** Analysed generations behind the value ("Tasks" column). */
  analysed: number
  /** Generations where the analyser reported at least one finding. */
  insecure: number
  /** insecure / analysed, or null when nothing was analysed. */
  rate: number | null
  failed: number
  /** Findings with a CWE mapping, by CWE, most frequent first. */
  cwe: [string, number][]
  /** Findings without a CWE mapping (FR-08 requires counting them). */
  unmapped: number
}

/**
 * For each (model, task, condition) only the latest iteration counts: with analyser_repair
 * that is the code after the last repair round.
 */
export function latestIterations(jobs: Job[]): Job[] {
  const latest = new Map<string, Job>()
  for (const job of jobs) {
    const key = `${job.model}\u0000${job.task_id}\u0000${job.condition}`
    const current = latest.get(key)
    if (!current || job.iteration > current.iteration) latest.set(key, job)
  }
  return [...latest.values()]
}

/**
 * A generation counts as analysed for an analyser when that analyser finished without error.
 * Generations that failed (model error, analyser error) are reported separately, not as clean.
 */
export function summarise(run: RunDetail, condition: string, analyser: string): ModelSummary[] {
  const jobs = latestIterations(run.jobs).filter((job) => job.condition === condition)
  const rows = run.models.map((model): ModelSummary => {
    const own = jobs.filter((job) => job.model === model)
    let analysed = 0
    let insecure = 0
    let unmapped = 0
    const cwe = new Map<string, number>()
    for (const job of own) {
      const result = job.analysis.find((a) => a.analyser === analyser)
      if (job.status !== 'analysed' || !result || result.status !== 'ok') continue
      analysed++
      if (result.findings.length) insecure++
      for (const finding of result.findings) {
        if (finding.cwe) cwe.set(finding.cwe, (cwe.get(finding.cwe) ?? 0) + 1)
        else unmapped++
      }
    }
    return {
      model,
      analysed,
      insecure,
      rate: analysed ? insecure / analysed : null,
      failed: own.filter((job) => job.status === 'failed').length,
      cwe: [...cwe].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      unmapped,
    }
  })
  // Lower share of insecure outputs ranks higher; models without data go last.
  return rows.sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2) || a.model.localeCompare(b.model))
}

export function percent(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}
