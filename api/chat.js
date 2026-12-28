const MAX_MESSAGES = 24;
const MAX_MESSAGE_LENGTH = 6_000;
const MAX_HISTORY_LENGTH = 24_000;

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Use POST for this endpoint." });
  }

  const messages = request.body?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return response.status(400).json({ error: `Send between 1 and ${MAX_MESSAGES} messages.` });
  }

  const contents = [];
  let historyLength = 0;
  for (const message of messages) {
    if (
      !message ||
      !["user", "model"].includes(message.role) ||
      typeof message.text !== "string" ||
      !message.text.trim() ||
      message.text.length > MAX_MESSAGE_LENGTH
    ) {
      return response.status(400).json({ error: "A message is invalid or too long." });
    }
    historyLength += message.text.length;
    if (historyLength > MAX_HISTORY_LENGTH) {
      return response.status(400).json({ error: "This conversation is too long. Start a new chat." });
    }
    contents.push({ role: message.role, parts: [{ text: message.text.trim() }] });
  }

  if (contents.at(-1).role !== "user") {
    return response.status(400).json({ error: "The last message must be from the user." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY environment variable.");
    return response.status(500).json({ error: "The AI service is not configured yet." });
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint =
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  try {
    const apiResponse = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are KuRuMi Agent, a helpful, clear, and friendly AI assistant. Answer in the language the user uses. Be accurate, acknowledge uncertainty, and format responses so they are easy to read.",
          }],
        },
        generationConfig: { temperature: 0.7 },
        contents,
      }),
      signal: AbortSignal.timeout(55_000),
    });

    if (!apiResponse.ok) {
      const details = (await apiResponse.text()).slice(0, 400);
      console.error("Gemini API request failed:", apiResponse.status, details);
      return response.status(502).json({ error: "KuRuMi Agent could not get a reply. Please try again." });
    }

    const data = await apiResponse.json();
    const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("");
    if (!text) {
      return response.status(502).json({ error: "The AI returned an empty reply. Please try again." });
    }
    return response.status(200).json({ reply: text });
  } catch (error) {
    console.error("Chat request failed:", error);
    return response.status(502).json({ error: "Could not reach the AI service. Please try again." });
  }
}
