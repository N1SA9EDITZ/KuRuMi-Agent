const axios = require("axios");

const MAX_MESSAGES = 24;
const MAX_HISTORY_LENGTH = 24_000;
const histories = new Map();

function getApiUrl() {
  const configuredUrl = process.env.KURUMI_AGENT_URL?.trim();
  if (!configuredUrl) {
    throw new Error("Set KURUMI_AGENT_URL to your deployed KuRuMi Agent URL.");
  }

  const baseUrl = new URL(configuredUrl);
  const localHttp = baseUrl.protocol === "http:" &&
    ["localhost", "127.0.0.1"].includes(baseUrl.hostname);
  if (baseUrl.protocol !== "https:" && !localHttp) {
    throw new Error("KURUMI_AGENT_URL must use HTTPS.");
  }
  return new URL("/api/chat", baseUrl).toString();
}

function fitHistory(messages) {
  const fitted = messages.slice(-MAX_MESSAGES);
  const length = () => fitted.reduce((total, message) => total + message.text.length, 0);

  while (fitted.length > 1 && (fitted[0].role !== "user" || length() > MAX_HISTORY_LENGTH)) {
    fitted.shift();
  }
  return fitted;
}

function saveHistory(threadID, messages) {
  histories.delete(threadID);
  histories.set(threadID, messages);
  if (histories.size > 200) {
    histories.delete(histories.keys().next().value);
  }
}

module.exports = {
  config: {
    name: "kurumi",
    version: "1.0.0",
    author: "N1SA9EDITZ",
    countDown: 5,
    role: 0,
    description: "Chat with KuRuMi Agent",
    category: "AI",
    guide: {
      en: "{pn} <message> | {pn} reset",
    },
  },

  onStart: async ({ api, event, args }) => {
    const threadID = String(event.threadID);
    const prompt = args.join(" ").trim();

    if (prompt.toLowerCase() === "reset") {
      histories.delete(threadID);
      return api.sendMessage("KuRuMi chat history cleared.", event.threadID, event.messageID);
    }
    if (!prompt) {
      return api.sendMessage("Usage: -kurumi <your message> (or -kurumi reset)", event.threadID, event.messageID);
    }
    if (prompt.length > 6_000) {
      return api.sendMessage("Please keep your message under 6,000 characters.", event.threadID, event.messageID);
    }

    try {
      const messages = fitHistory([
        ...(histories.get(threadID) || []),
        { role: "user", text: prompt },
      ]);
      const result = await axios.post(
        getApiUrl(),
        { messages },
        { headers: { "Content-Type": "application/json" }, timeout: 60_000 },
      );
      const reply = result.data?.reply;
      if (typeof reply !== "string" || !reply.trim()) {
        throw new Error("The agent returned an empty reply.");
      }

      saveHistory(threadID, [...messages, { role: "model", text: reply }]);
      return api.sendMessage(reply, event.threadID, event.messageID);
    } catch (error) {
      const detail = error.response?.data?.error || error.message || "Unknown error";
      console.error("KuRuMi command failed:", detail);
      return api.sendMessage(`KuRuMi Agent error: ${detail}`, event.threadID, event.messageID);
    }
  },
};
