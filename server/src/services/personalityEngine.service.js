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
  "like", "literally", "basically", "actually", "really", "probably", "maybe",
  "thing", "things", "stuff", "something", "anything", "nothing", "way", "kinda",
  "sorta", "ig", "ngl", "tbh", "btw", "idk", "imo", "fr", "bc", "rn", "pls",
  "please", "thanks", "thank", "yes", "no", "oh", "ah", "hmm", "hm", "eh",
  "hey", "hi", "hello", "bye", "lol", "lmao", "lmfao", "rofl", "haha", "hahaha",
  "hehe", "omg", "wtf", "wth", "bruh", "dude", "man", "bro", "sis", "yep",
  "nope", "nah", "ya", "yea", "yup", "sup", "wanna", "lemme",
  // Hindi / Hinglish function words (romanized) — filter from top words, not from Hinglish detection
  "hai", "hain", "ho", "hun", "hu", "tha", "thi", "the", "hoga", "hogi", "hongi",
  "nahi", "nhi", "na", "kya", "kyun", "kyu", "kab", "kahan", "kaha", "kitna",
  "kitni", "kitne", "ka", "ke", "ki", "ko", "se", "mein", "main", "par", "pe",
  "aur", "bhi", "toh", "hi", "mat", "matlab", "bas", "phir", "fir", "abhi",
  "acha", "accha", "theek", "thik", "bilkul", "bahut", "sab", "ek", "do", "teen",
  "tera", "teri", "tere", "mera", "meri", "mere", "hum", "tum", "aap", "apna",
  "apni", "apne", "usko", "isko", "unke", "unka", "yeh", "ye", "woh", "vo",
  "wali", "wale", "wala", "kar", "karna", "kiya", "raha", "rahi", "rahe", "raho",
  "gaya", "gayi", "gaye", "dekho", "suno", "yaar", "chal", "chalo", "mujhe",
  "tujhe", "humko", "aapko", "unko", "isse", "usse", "jisse", "agar", "to",
  "tab", "wahi", "yahi", "kuch", "koi", "kabhi", "kabse", "jaldi", "zyada",
  "kam", "sirf", "phirse", "waise", "aisa", "aise", "aisi", "waisa",
]);

/** Distinct Hindi-script chat tokens in Latin letters — if any appear, treat as Hinglish. */
const HINGLISH_MARKERS = new Set([
  "hai",
  "hain",
  "nahi",
  "nhi",
  "kya",
  "kyun",
  "kyu",
  "acha",
  "accha",
  "theek",
  "thik",
  "yaar",
  "matlab",
  "toh",
  "tha",
  "thi",
  "raha",
  "rahi",
  "rahe",
  "tera",
  "teri",
  "mera",
  "meri",
  "mujhe",
  "tujhe",
  "humko",
  "aapko",
  "isko",
  "usko",
  "yeh",
  "ye",
  "woh",
  "wali",
  "wale",
  "kahan",
  "kaha",
  "abhi",
  "bilkul",
  "dekho",
  "suno",
  "chal",
  "chalo",
  "zyada",
  "kabhi",
  "kuch",
  "phir",
  "fir",
  "bas",
  "bhi",
]);

const EMOJI_REGEX =
  /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|\u{FE0F}/gu;

/**
 * Strip URLs, emails, @handles, long phone-like runs, and invisible chars before word stats.
 */
function cleanTextForAnalysis(text) {
  return (
    text
      .replace(/https?:\/\/\S+/gi, " ")
      .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, " ")
      .replace(/@\w+/g, " ")
      .replace(/\+\d[\d\s\-().]{7,}\d/g, " ")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function tokenize(text) {
  const cleaned = cleanTextForAnalysis(text).toLowerCase();
  return cleaned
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

function detectHinglish(texts) {
  for (const t of texts) {
    for (const w of tokenize(t)) {
      if (HINGLISH_MARKERS.has(w)) return true;
    }
  }
  return false;
}

/**
 * Builds a compact personality profile for prompts and API responses.
 */
export function buildPersonalityProfile(messages) {
  const texts = messages.map((m) => cleanTextForAnalysis(m.text || "")).filter(
    (t) => t.length > 0
  );
  const n = texts.length;

  if (n === 0) {
    return {
      messageCount: 0,
      averageMessageLength: 0,
      emojisPerMessage: 0,
      messageLengthStyle: "short",
      emojiUsage: "moderate",
      hinglish: false,
      topEmojis: [],
      topWords: [],
    };
  }

  const lengths = texts.map((t) => t.length);
  const sumLen = lengths.reduce((a, b) => a + b, 0);
  const averageMessageLength = Math.round((sumLen / n) * 10) / 10;

  let emojiTotal = 0;
  const emojiTopCounts = new Map();
  for (const t of texts) {
    const { total, counts } = countEmojisInText(t);
    emojiTotal += total;
    for (const [emoji, c] of counts) {
      emojiTopCounts.set(emoji, (emojiTopCounts.get(emoji) || 0) + c);
    }
  }

  const emojisPerMessage = Math.round((emojiTotal / n) * 100) / 100;

  const topEmojis = [...emojiTopCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([emoji, count]) => ({ emoji, count }));

  const wordCounts = new Map();
  for (const t of texts) {
    for (const w of tokenize(t)) {
      if (STOP.has(w)) continue;
      wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
    }
  }

  const topWords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word, count]) => ({ word, count }));

  const messageLengthStyle =
    averageMessageLength < 40 ? "short" : "long";

  const emojiUsage =
    emojisPerMessage > 0.1 ? "high emoji usage" : "moderate";

  const hinglish = detectHinglish(texts);

  return {
    messageCount: n,
    averageMessageLength,
    emojisPerMessage,
    messageLengthStyle,
    emojiUsage,
    hinglish,
    topEmojis,
    topWords,
  };
}
