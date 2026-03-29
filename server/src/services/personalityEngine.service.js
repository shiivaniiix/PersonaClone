const STOP = new Set([
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "is", "are", "was", "were", "be", "been", "being", "have",
  "has", "had", "do", "does", "did", "will", "would", "could", "should",
  "may", "might", "must", "shall", "can", "need", "this", "that", "these",
  "those", "i", "you", "he", "she", "it", "we", "they", "me", "him", "her",
  "us", "them", "my", "your", "his", "its", "our", "their", "what", "which",
  "who", "whom", "when", "where", "why", "how", "all", "each", "every",
  "both", "few", "more", "most", "other", "some", "such", "no", "nor", "not",
  "only", "own", "same", "so", "than", "too", "very", "just", "also", "now",
  "here", "there", "then", "once", "im", "dont", "cant", "wont", "isnt",
  "didnt", "doesnt", "havent", "hasnt", "wasnt", "werent", "youre", "youve",
  "ill", "id", "ive", "thats", "its", "lets", "gonna", "gotta", "yeah", "ok",
  "okay", "uh", "um",
]);

const EMOJI_REGEX =
  /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|\u{FE0F}/gu;

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ""))
    .filter((w) => w.length > 1);
}

function countEmojisInText(text) {
  const counts = new Map();
  let total = 0;
  for (const m of text.matchAll(EMOJI_REGEX)) {
    const ch = m[0];
    total += 1;
    counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  return { total, counts };
}

export function buildPersonalityProfile(messages) {
  const texts = messages.map((m) => m.text).filter(Boolean);
  const n = texts.length;

  if (n === 0) {
    return {
      messageCount: 0,
      averageMessageLength: 0,
      medianMessageLength: 0,
      emojiUsage: {
        totalEmojis: 0,
        emojisPerMessage: 0,
        uniqueEmojis: 0,
        topEmojis: [],
      },
      commonWords: [],
      vocabularyRichness: 0,
    };
  }

  const lengths = texts.map((t) => t.length);
  const sumLen = lengths.reduce((a, b) => a + b, 0);
  const sorted = [...lengths].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];

  let emojiTotal = 0;
  const emojiTopCounts = new Map();
  for (const t of texts) {
    const { total, counts } = countEmojisInText(t);
    emojiTotal += total;
    for (const [emoji, c] of counts) {
      emojiTopCounts.set(emoji, (emojiTopCounts.get(emoji) || 0) + c);
    }
  }

  const topEmojis = [...emojiTopCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([emoji, count]) => ({ emoji, count }));

  const wordCounts = new Map();
  let tokenTotal = 0;
  for (const t of texts) {
    for (const w of tokenize(t)) {
      if (STOP.has(w)) continue;
      tokenTotal += 1;
      wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
    }
  }

  const commonWords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 25)
    .map(([word, count]) => ({ word, count }));

  const vocabularyRichness =
    tokenTotal > 0 ? wordCounts.size / tokenTotal : 0;

  return {
    messageCount: n,
    averageMessageLength: Math.round((sumLen / n) * 10) / 10,
    medianMessageLength: Math.round(median * 10) / 10,
    emojiUsage: {
      totalEmojis: emojiTotal,
      emojisPerMessage: Math.round((emojiTotal / n) * 100) / 100,
      uniqueEmojis: emojiTopCounts.size,
      topEmojis,
    },
    commonWords,
    vocabularyRichness: Math.round(vocabularyRichness * 1000) / 1000,
  };
}
