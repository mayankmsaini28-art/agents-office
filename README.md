# Hardlaunch AI Workforce

Fresh Hardlaunch workforce command center inspired by the visual language of Agents Office and rebuilt from scratch for Hardlaunch + Google Gemini.

## Start

1. Copy .env.example to .env
2. Set GEMINI_API_KEY locally. Never commit the real key.
3. Run npm start
4. Open http://localhost:8787

## Workforce

17 AI employees: Operations Manager, Lead Researcher, 2 Lead Generators, 2 Lead Qualifiers, Sales Manager, 3 Sales Agents, Email Agent, Content Agent, Executive Assistant, Finance Agent, Technical Agent, and 2 HR Agents.

## Architecture

The Operations Manager converts owner commands into tasks. Employees share the CRM, tasks, activity log and memory layer. External actions can later be connected behind explicit approval gates.