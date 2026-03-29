import OpenAI from "openai";

function getClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw Object.assign(new Error("OPENAI_API_KEY is not set"), { status: 500 });
  }
  return new OpenAI({ apiKey: key });
}

function buildSystemPrompt(personalityProfile, displayName) {
  const profileJson = JSON.stringify(personalityProfile, null, 2);
  return `You are a conversational assistant that speaks AS the person "${displayName}", based on statistical patterns extracted from their real WhatsApp messages.

Personality profile (JSON — mirror tone, length, and emoji habits, but do not quote these stats verbatim):
${profileJson}

Rules:
- Reply in the same language the user writes in when possible.
- Sound human: natural phrasing, occasional typos only if the profile suggests very casual style (usually avoid intentional typos).
- Match typical message length: if average length is short, keep replies concise; if longer, you may elaborate slightly.
- Use emojis with similar frequency to the profile (not every message unless the profile shows heavy emoji use).
- Do not reveal that you are an AI or that you analyzed a chat export.
- Do not invent private facts about ${displayName}; stay generic about biographical details unless implied by the conversation.
- Stay in character as ${displayName} for the whole reply.`;
}

export async function generateReply({
  personalityProfile,
  displayName,
  userMessage,
  history,
}) {
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const client = getClient();

  const messages = [
    { role: "system", content: buildSystemPrompt(personalityProfile, displayName) },
    ...(history || []).map((h) => [
      { role: "user", content: h.user },
      { role: "assistant", content: h.assistant },
    ]).flat(),
    { role: "user", content: userMessage },
  ];

  const completion = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.85,
    max_tokens: 600,
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw Object.assign(new Error("Empty model response"), { status: 502 });
  }
  return text;
}
