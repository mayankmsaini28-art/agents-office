# Hardlaunch AI Workforce

The dashboard is backed by a lightweight Node server and the Gemini API.

## Run locally

Create a local `.env` at the repository root:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
PORT=8787
```

The server also accepts `workforce-dashboard/.env`.

Start it from the repository root:

```powershell
node .\workforce-dashboard\server.mjs
```

Then open `http://localhost:8787`.

## What is connected
- AI Operations Manager command routing
- Individual employee chat
- Shared persistent CRM, tasks, activity, approvals and memory data
- Employee roster from `workforce.agents.json`
- Gemini API through server-side REST calls
- Health endpoint for provider status

The API key is server-side only. Never put it in frontend JavaScript or commit it to GitHub.

## Architecture
Frontend: HTML/CSS/JavaScript in `workforce-dashboard/`.
Backend: Node HTTP server in `workforce-dashboard/server.mjs`.
Storage: local JSON data store for development. The next production step is Postgres/Supabase plus authentication.

## Important Gemini setup
The API key must belong to the same Google AI Studio project that has the active paid billing account. If Gemini returns a project/billing error after billing is enabled, create a fresh API key from that paid project and replace the local `GEMINI_API_KEY`.

Google's Gemini API uses the `x-goog-api-key` header with `generateContent`.