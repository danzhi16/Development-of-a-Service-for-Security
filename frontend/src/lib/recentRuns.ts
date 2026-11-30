// The backend has no GET /runs list yet, so the UI remembers the runs opened in this browser.
const KEY = 'recent-runs'
const LIMIT = 20

export function recentRuns(): number[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(Number.isInteger) : []
  } catch {
    return []
  }
}

export function rememberRun(id: number): void {
  const ids = [id, ...recentRuns().filter((other) => other !== id)].slice(0, LIMIT)
  localStorage.setItem(KEY, JSON.stringify(ids))
}
