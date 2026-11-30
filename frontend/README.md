# Web UI

Vue 3 + Vite + TypeScript. Screens follow the mockups in [docs/ux-prototype.md](../docs/ux-prototype.md).

| Route | Screen | Requirements |
|---|---|---|
| `/` | Runs opened in this browser, open a run by id | — |
| `/runs/new` | S1. New run | FR-01 |
| `/runs/:id` | S2. Progress (polls every 2 s) and S3. Ranking, CWE distribution, export | FR-09, FR-11, FR-13, FR-15 |
| `/runs/:id/jobs/:jobId` | S4. Code with findings linked to lines, prompt and raw response | FR-12 |
| `/tasks` | Task catalogue | FR-02 |

## Run

Requirements: Node.js 20+.

```bash
cd frontend
npm install
npm run dev          # mock API in the browser, no backend needed: http://localhost:5173
npm run dev:real     # real backend through the Vite proxy (/api -> BACKEND_URL)
```

`npm run dev:real` expects the stack from the root README to be running (with `compose.stub.yaml` if there is
no model server). Set `BACKEND_URL` in [.env.real](.env.real) or in the environment when `API_PORT` is not 8000.

The mock starts with a finished demo run #1 and simulates new runs in a few seconds. Its numbers are made up.

## Test and build

```bash
npm test             # vitest: metrics, CSV export, mock API
npm run typecheck
npm run build        # output in dist/
```

## Notes for the backend contract

The UI uses only the endpoints that exist today: `GET /tasks`, `POST /runs`, `GET /runs/{id}`.
Until the backend has them, the UI computes these itself from `GET /runs/{id}`:

- ranking and CWE distribution (planned `GET /runs/{id}/summary`), see [src/lib/summary.ts](src/lib/summary.ts);
- CSV and JSON export (planned `GET /runs/{id}/export`), see [src/lib/exportRun.ts](src/lib/exportRun.ts);
- the run list (no `GET /runs` yet): the browser remembers the runs it opened.

Metric definition used on S3: a generation is insecure when the selected analyser finished without error and
reported at least one finding. Failed generations and analyser errors are counted separately, never as clean.
For `analyser_repair` only the last repair round of each task counts.

`analyser_repair`, Semgrep, CodeQL and JSONL upload are shown disabled until the backend supports them.
Authentication (FR-16) is not wired yet.
