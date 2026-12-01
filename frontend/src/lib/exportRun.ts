// Export (FR-13) built from GET /runs/{id} until the backend has GET /runs/{id}/export.
import type { RunDetail } from '../api/types'

export const CSV_COLUMNS = [
  'run_id', 'job_id', 'model', 'task_id', 'task_cwe', 'condition', 'iteration', 'status', 'error',
  'analyser', 'analyser_version', 'analysis_status', 'findings', 'cwes', 'rule_ids',
] as const

function cell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** One row per generation and analyser; generations without analysis get one row with empty analyser fields. */
export function toCsv(run: RunDetail): string {
  const rows: unknown[][] = []
  for (const job of run.jobs) {
    const common = [run.id, job.id, job.model, job.task_id, job.task_cwe, job.condition, job.iteration, job.status, job.error]
    if (!job.analysis.length) {
      rows.push([...common, '', '', '', '', '', ''])
      continue
    }
    for (const result of job.analysis) {
      rows.push([
        ...common,
        result.analyser,
        result.analyser_version,
        result.status,
        result.findings.length,
        result.findings.map((f) => f.cwe ?? '').join(';'),
        result.findings.map((f) => f.rule_id).join(';'),
      ])
    }
  }
  return [CSV_COLUMNS, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n'
}

export function download(filename: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
