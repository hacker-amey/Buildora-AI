# Buildora — One AI. An Entire Tech Team.

This package is a single-service full-stack prototype that can be deployed directly to Render.

## Local run

```bash
npm install
npm start
```

Open http://localhost:4000

## Optional real Claude mode
Create a `.env` file based on `.env.example` and set `ANTHROPIC_API_KEY`. The server keeps the key on the backend; the browser never receives it.

## Deploy to Render

1. Push this folder to GitHub.
2. In Render, create **New + Web Service** and select the GitHub repository.
3. Build command: `npm install`
4. Start command: `npm start`
5. Runtime: Node
6. Add `ANTHROPIC_API_KEY` as a secret only if you want AI mode.
7. Deploy.

The resulting `https://....onrender.com` URL is the public prototype URL.

## Included backend routes

POST /api/projects
POST /api/projects/:id/build
GET /api/projects/:id
GET /api/projects/:id/agents
GET /api/projects/:id/logs
GET /api/projects/:id/tests
GET /api/projects/:id/security
POST /api/projects/:id/approve
POST /api/projects/:id/deploy
POST /api/ai/analyze
POST /api/ai/debug
GET /api/health

Demo Mode is deterministic and does not require an external AI key.
