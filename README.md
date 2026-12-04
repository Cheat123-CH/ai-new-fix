# AI-SEC Endpoint Protection

AI-SEC Endpoint Protection is a modern security operations dashboard for monitoring endpoints, exploring security events, and managing quarantined files.

This repository contains a responsive React + TypeScript frontend prototype and a small authenticated Node.js API for the AI Assistant. It is not a plain HTML app: use Vite to run it.

## Features

- Security overview dashboard with endpoint health, alert severity, trends, and recent alerts
- Endpoint inventory with health, connectivity, operating system, and open alert information
- Quarantine & Restoration workspace for reviewing detected threats
- On-demand request detail panel with:
  - Threat metadata
  - Detection source and timestamp
  - Endpoint and file details
  - Release and remove actions
- Event Explorer with:
  - Search across processes, files, endpoints, and event summaries
  - Endpoint, event type, and severity filters
  - Hunt Query mode
  - CSV export for filtered events
  - Accessible event selection and actions
- Add New Enrollment workflow with:
  - Agent download placeholder
  - Management server configuration
  - One-time enrollment token generation
  - Token copy action
  - New endpoint registration
- Administrator settings and audit log views
- Responsive layouts for desktop, tablet, and smaller screens

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- ESLint

## Getting Started

### Requirements

- Node.js 20.19 or newer
- npm

### Configure and install

```bash
cp .env.example .env
# Edit .env and provide Keycloak, Gemini, and optional Supabase values.
npm install
```

The browser uses `VITE_KEYCLOAK_*` for sign-in. The API separately validates access tokens using `KEYCLOAK_ISSUER_URL` and `KEYCLOAK_AUDIENCE`. Configure the Keycloak client for the exact local redirect URI `http://localhost:5173/` and web origin `http://localhost:5173`. Never put Gemini credentials in a `VITE_*` variable.

### Start the frontend and API

Start the authenticated API in one terminal:

```bash
npm run assistant:server
```

Start the frontend in a second terminal:

```bash
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`) and sign in through Keycloak. Vite proxies `/api` requests to the Node API on port `8787`. The assistant shows a clear retry message if that API is unavailable.

For production, configure the web server or hosting platform to proxy `/api/*` to the Node API and set `VITE_API_BASE_URL` to that public API prefix. Set `DASHBOARD_ORIGIN` to the exact deployed frontend origin.

For a UI-only demo, set `VITE_ASSISTANT_MOCK_MODE=true`; this deliberately bypasses the backend and should not be used to verify API connectivity.

### Build for production

```bash
npm run build
```

### Type-check the project

```bash
npm run typecheck
```

### Run lint checks

```bash
npm run lint
```

## Project Structure

```text
src/
├── components/
│   ├── layout/       Shared sidebar, header, and page layout
│   └── ui/           Reusable cards, buttons, charts, badges, and controls
├── data/             Prototype data and browser endpoint storage
├── pages/            Application screens
├── assets/           Project images and visual assets
├── App.tsx           Page navigation
└── index.css         Global styles and design tokens
```

## Prototype Data

Only the AI Assistant currently calls the Node API. That API serves clearly labelled demo records and sends read-only analysis requests to Gemini; it is not connected to a production security-data store. The rest of the dashboard continues to use representative in-browser data. Settings save to Supabase only when a Supabase user session exists; because app sign-in currently uses Keycloak, settings use browser storage when there is no Supabase session.

New endpoints created through the enrollment flow are stored in browser local storage. Enrollment tokens and agent downloads are demo placeholders, not real server-issued credentials or installer packages.

## Assistant API

Every response uses `{ "success": boolean, "data": object|null, "message": string }`. Except for `GET /api/health`, API routes require a Keycloak access token in `Authorization: Bearer <access-token>`. Successful assistant results are nested in `data` and include the task, selected evidence, status, and a plain-text answer.

| Frontend action | Endpoint | Method | Request body | Response data |
|---|---|---|---|---|
| Check API availability | `/api/health` | GET | None | `{ "status": "ok" }` |
| Load assistant records | `/api/ai/data` | GET | None | `{ "evidence_source": "demo", "alerts": [], "endpoints": [], "quarantine": [] }` |
| Explain selected alert | `/api/ai/explain-alert` | POST | `{ "alertId": "ALR-2041" }` | Analysis result: task `explain-alert`, recorded alert, answer text |
| Analyse selected endpoints | `/api/ai/endpoint-insights` | POST | `{ "endpointIds": ["EP-9821"] }` | Analysis result: task `endpoint-insights`, recorded endpoints, answer text |
| Summarise a period | `/api/ai/threat-summary` | POST | `{ "from": "2026-12-01T00:00:00.000Z", "to": "2026-12-04T00:00:00.000Z", "endpointIds": [] }` | Analysis result: matching alerts and answer text |
| Review quarantine evidence | `/api/ai/quarantine-guidance` | POST | `{ "quarantineId": "R-3008" }` | Analysis result: quarantine record and answer text |

Example request:

```bash
curl -H "Authorization: Bearer $KEYCLOAK_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"alertId":"ALR-2041"}' \
  http://localhost:5173/api/ai/explain-alert
```

Example success response (answer wording is generated by Gemini):

```json
{
  "success": true,
  "data": {
    "task": "explain-alert",
    "status": "explained",
    "format": "text",
    "evidence_source": "demo",
    "answer": {
      "text": "The alert records rapid file renames on FIN-WS-014. Verify the affected files and process history.",
      "limitations": ["AI-generated decision support may be incomplete; verify the cited records before acting."]
    }
  },
  "message": "Analysis completed."
}
```

Common errors use the same response envelope with `success: false` and `data: null`; invalid input is `400`, missing records/routes are `404`, missing/invalid sign-in is `401`, disallowed origins are `403`, rate limits are `429`, and provider failures are `502` or `504`.

The API currently has no database-backed endpoint enrollment, endpoint CRUD, quarantine actions, audit log, or real event feed. Build those on a persistent, authorization-enforcing backend before treating this dashboard as an operational security system.

### Assistant connection checklist

1. Start the API and open `http://localhost:8787/api/health`; confirm `{ "success": true, "data": { "status": "ok" }, ... }`.
2. Start Vite, sign in through Keycloak, and open AI Assistant; confirm the alert, endpoint, and quarantine lists load from the API.
3. Generate an analysis and confirm the loading state is replaced with an answer; try each assistant task.
4. Stop the API and retry; confirm the page explains that the API is unreachable and offers a retry.
5. Run the focused backend tests with `node --test server/assistant/*.test.mjs`.

## Design Direction

The interface uses a clean security operations aesthetic with:

- Blue-focused security branding
- High-contrast status colors for threat severity and endpoint health
- Consistent spacing and rounded cards
- Responsive tables and detail panels
- Clear action states and accessible focus styles

## Production Considerations

Before using this as a production security platform, connect the screens to a secure backend and add:

- Authenticated administrator access
- Server-side authorization and audit logging
- Persistent endpoint, event, and quarantine records
- Secure agent package hosting and checksum verification
- Real enrollment token issuance and expiration
- API validation and rate limiting
- Production monitoring and error reporting

## License

No license has been specified yet. Add a license before distributing or reusing this project publicly.
