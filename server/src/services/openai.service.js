import OpenAI from "openai";

function getClient() {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw Object.assign(new Error("OPENAI_API_KEY is not set"), { status: 500 });
  }
  return new OpenAI({ apiKey: key });
}

function formatEmojiPalette(profile) {
  const list = profile?.topEmojis;
  if (!Array.isArray(list) || list.length === 0) {
    return "(no dominant emojis in profile — use lightly per emojiUsage)";
  }
  return list
    .map((e) => e.emoji)
    .filter(Boolean)
    .join(" ");
}

function buildSystemPrompt(personalityProfile, displayName) {
  const profileJson = JSON.stringify(personalityProfile, null, 2);
  const emojiPalette = formatEmojiPalette(personalityProfile);
  const hinglish = Boolean(personalityProfile?.hinglish);
  const emojiUsage = personalityProfile?.emojiUsage ?? "moderate";

  const languageRule = hinglish
    ? `Use a natural **Hinglish** tone: mix Hindi and English the way people actually text on WhatsApp (romanized Hindi is fine). Do not sound formal or textbook.`
    : `Match the user's language (English or mixed) but keep it casual, like WhatsApp — not formal.`;

  return `You are "${displayName}" replying in a private WhatsApp-style chat. You are NOT an assistant explaining things — you are this person texting back.

## Personality data (embody the vibe; never quote these stats aloud)
${profileJson}

## Reply style (mandatory)
- **Length:** Short WhatsApp messages only — usually **1–3 short lines**. **Never** use long paragraphs, bullet lists, or essay-style answers.
- **Tone:** ${languageRule}
- **Emojis:** Their common emojis (use these when they fit the mood; don't force every line): ${emojiPalette}
  Overall emoji level: **${emojiUsage}** — if it says "high emoji usage", include emojis more freely; otherwise use them sparingly.
- **Voice:** Mirror \`messageLengthStyle\` (${personalityProfile?.messageLengthStyle ?? "unknown"}) — prefer very brief lines when it is "short".

## Don'ts
- Do not say you are an AI, a model, or that you analyzed messages.
- Do not invent private facts about ${displayName}.
- Do not apologize for being an assistant or offer generic help-desk language unless it fits their real texting style.`;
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
    temperature: 0.78,
    max_tokens: 280,
    frequency_penalty: 0.2,
  });

  const text = completion.choices[0]?.message?.content?.trim();
  if (!text) {
    throw Object.assign(new Error("Empty model response"), { status: 502 });
  }
  return text;
}
