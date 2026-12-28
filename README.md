# KuRuMi Agent

A Gemini-powered AI chat assistant with a responsive chat interface. The API key stays on the server and is never sent to the browser.

## Deploy to Vercel

1. Import this repository into Vercel.
2. In **Project Settings → Environment Variables**, add `GEMINI_API_KEY` with your rotated Google AI Studio API key.
3. Optionally add `GEMINI_MODEL` (defaults to `gemini-4-hydrogen`).
4. Deploy. The web app is served from `public/`; its serverless chat API is at `/api/chat`.

No build command or third-party packages are required. The UI is branded KuRuMi Agent and displays N1SA9EDITZ as its owner.

## API and GoatBot

After deployment, the JSON endpoint is `https://<your-vercel-domain>/api/chat`. It accepts a `POST` body with a `messages` array and returns `{ "reply": "..." }`. Setup steps, a complete request/response example, and the GoatBot V3 `kurumi` command are in [the API and GoatBot guide](docs/GOATBOT.md).

## Local development

Use the Vercel CLI to run the static site and serverless function together:

```bash
npx vercel dev
```

Set `GEMINI_API_KEY` in the local environment before running.
