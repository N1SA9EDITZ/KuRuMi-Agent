# KuRuMi Agent API and GoatBot

The chat page and API share the same Vercel domain. After deploying the agent, the API URL is:

```text
https://<your-vercel-domain>/api/chat
```

Replace `<your-vercel-domain>` with the Vercel domain shown in the project dashboard. For example, if the site is `https://kurumi-agent.vercel.app`, the API URL is `https://kurumi-agent.vercel.app/api/chat`.

The server calls Google's Gemini Interactions API at `https://generativelanguage.googleapis.com/v1beta/interactions`, using `gemini-4-hydrogen` by default. Set `GEMINI_API_KEY` in Vercel to a valid, private key. You can override the model with the `GEMINI_MODEL` environment variable.

## JSON API

- Method: `POST`
- Header: `Content-Type: application/json`
- Body:

```json
{
  "messages": [
    {
      "role": "user",
      "text": "Hello, KuRuMi Agent!"
    }
  ]
}
```

- Success response:

```json
{
  "reply": "Hello! How can I help?"
}
```

Conversation history may be included by sending alternating `user` and `model` messages in `messages`. The last message must be from `user`. The API accepts up to 24 messages and 24,000 total characters.

## GoatBot V3 command

This command follows the repository's `scripts/cmds` module format and uses its existing `axios` dependency.

1. Copy [`goatbot/kurumi.cjs`](../goatbot/kurumi.cjs) into the GoatBot repo as `scripts/cmds/kurumi.js`.
2. Set `KURUMI_AGENT_URL` in the GoatBot host environment to the **base website URL**, not the API path. Example:

   ```text
   KURUMI_AGENT_URL=https://kurumi-agent.vercel.app
   ```

3. Keep `GEMINI_API_KEY` set in the agent's Vercel project environment; do not put the Gemini key in GoatBot.
4. Restart GoatBot and use its configured prefix:

   ```text
   -kurumi What can you help me with?
   -kurumi reset
   ```

The command keeps a short conversation history in memory per chat thread. It clears when GoatBot restarts or when `-kurumi reset` is used.
