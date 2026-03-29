/**
 * Scores how well a generated reply matches the stored personality profile.
 * Returns 0–100 overall + per-dimension scores.
 */

const EMOJI_IN_TEXT =
  /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|\u{FE0F}/gu;

function extractWords(text) {
  const lower = text.toLowerCase();
  const out = new Set();
  for (const m of lower.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (m[0].length > 1) out.add(m[0]);
  }
  return out;
}

function extractEmojis(text) {
  const set = new Set();
  for (const m of text.matchAll(EMOJI_IN_TEXT)) {
    if (m[0]) set.add(m[0]);
  }
  return set;
}

function scoreWords(reply, topWords) {
  if (!Array.isArray(topWords) || topWords.length === 0) {
    return { score: 85, matched: [] };
  }

  const replyWords = extractWords(reply);
  const matched = [];
  const consider = topWords.slice(0, 10);
  for (const { word } of consider) {
    if (!word) continue;
    const w = word.toLowerCase();
    if (replyWords.has(w)) matched.push(w);
  }

  const pool = Math.min(5, consider.length);
  const hitRate = matched.length / pool;
  let score = Math.round(35 + hitRate * 65);
  if (matched.length === 0) score = 38;
  else if (matched.length === 1) score = Math.max(score, 62);
  else if (matched.length >= 2) score = Math.max(score, 82);
  if (matched.length >= 3) score = 100;

  return { score: Math.min(100, Math.max(0, score)), matched };
}

function scoreEmoji(reply, topEmojis, emojiUsage) {
  const replyEmojis = extractEmojis(reply);
  const hasAnyEmoji = replyEmojis.size > 0;

  if (!Array.isArray(topEmojis) || topEmojis.length === 0) {
    if (!hasAnyEmoji) return { score: 80, usedTop: [], note: "no_profile_emojis" };
    return { score: 85, usedTop: [], note: "no_profile_emojis" };
  }

  const topSet = new Set(topEmojis.map((e) => e.emoji).filter(Boolean));
  const usedTop = [...replyEmojis].filter((e) => topSet.has(e));

  if (usedTop.length > 0) {
    return { score: 100, usedTop };
  }

  if (hasAnyEmoji) {
    return { score: 68, usedTop: [] };
  }

  const high = emojiUsage === "high emoji usage";
  if (high) {
    return { score: 38, usedTop: [] };
  }

  return { score: 55, usedTop: [] };
}

function scoreLength(reply, averageMessageLength, messageLengthStyle) {
  const len = [...reply].length;
  const avg = typeof averageMessageLength === "number" && averageMessageLength > 0
    ? averageMessageLength
    : 45;

  const isShort = messageLengthStyle === "short";
  const target = isShort ? Math.min(avg, 90) : Math.min(avg * 1.2, 200);
  const spread = isShort ? avg * 0.65 : avg * 0.85;

  const diff = Math.abs(len - target);
  let score = 100 - (diff / Math.max(spread, 15)) * 55;
  if (isShort && len > 220) score -= 25;
  if (isShort && len > 400) score = Math.min(score, 35);

  return {
    score: Math.min(100, Math.max(0, Math.round(score))),
    replyLength: len,
    targetApprox: Math.round(target),
  };
}

/**
 * @param {string} reply
 * @param {object} personalityProfile
 * @returns {{ scorePercent: number, breakdown: { words: number, emoji: number, length: number, details: object } }}
 */
export function computeCloneAccuracy(reply, personalityProfile) {
  const p = personalityProfile || {};
  const text = typeof reply === "string" ? reply : "";

  const w = scoreWords(text, p.topWords);
  const e = scoreEmoji(text, p.topEmojis, p.emojiUsage);
  const l = scoreLength(text, p.averageMessageLength, p.messageLengthStyle);

  const weights = { words: 0.34, emoji: 0.33, length: 0.33 };
  const overall =
    w.score * weights.words + e.score * weights.emoji + l.score * weights.length;

  return {
    scorePercent: Math.min(100, Math.max(0, Math.round(overall))),
    breakdown: {
      words: w.score,
      emoji: e.score,
      length: l.score,
      details: {
        matchedWords: w.matched,
        usedTopEmojis: e.usedTop,
        replyLength: l.replyLength,
        lengthTargetApprox: l.targetApprox,
      },
    },
  };
}
