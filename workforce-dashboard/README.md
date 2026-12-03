# Hardlaunch AI Workforce

The dashboard is now backed by a lightweight Node server.

## Run
1. Set OPENAI_API_KEY in your environment.
2. Run `npm run workforce`.
3. Open `http://localhost:8787`.

## What is connected
- AI Operations Manager command routing
- Individual employee chat
- Shared in-memory activity/memory feed
- Employee roster from `workforce.agents.json`
- Health endpoint for provider status

The API key is server-side only. Do not put it in frontend JavaScript or commit it to GitHub.

## Next production layer
Replace the in-memory store with Postgres/Supabase, add authenticated users, persistent CRM/tasks, and explicit approval gates for email, WhatsApp, ads, finance, and other external actions.
