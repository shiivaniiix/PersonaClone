/**
 * Parses common WhatsApp export formats and returns messages for a given sender.
 * Supports:
 * - [DD/MM/YYYY, HH:MM:SS] Name: message
 * - DD/MM/YYYY, HH:MM - Name: message
 * - M/D/YY, H:MM AM/PM - Name: message
 * Multi-line messages: continuation lines without a new header attach to previous.
 */

const LINE_PATTERNS = [
  /^\[(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\]\s*([^:]+):\s*(.*)$/i,
  /^(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}),\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)\s*[-–—]\s*([^:]+):\s*(.*)$/i,
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s*(\d{1,2}:\d{2}\s*[AP]M)\s*-\s*([^:]+):\s*(.*)$/i,
];

/** Normalized line text (no outer <>) for known WhatsApp system / omitted content lines. */
const OMITTED_INNER = new Set([
  "media omitted",
  "image omitted",
  "video omitted",
  "audio omitted",
  "gif omitted",
  "document omitted",
  "sticker omitted",
  "contact card omitted",
  "location omitted",
  "live location omitted",
  "poll omitted",
]);

const PLACEHOLDER_LINE_RES = [
  /^(?:media|image|video|audio|gif|sticker|document|contact card|location|poll|live location)\s+omitted\.?$/i,
  /^this message (?:was )?deleted\.?$/i,
  /^(?:you deleted this message|this message was deleted)\.?$/i,
  /^missed (?:voice|video) call\.?$/i,
  /^(?:image|video|audio|document) \((?:omitted|not included)\)\.?$/i,
];

function normalizeName(name) {
  return name.replace(/\u200e|\u200f/g, "").trim();
}

function namesMatch(target, candidate) {
  const a = target.trim().toLowerCase();
  const b = candidate.trim().toLowerCase();
  return a === b || b.includes(a) || a.includes(b);
}

function stripOuterAngleBrackets(s) {
  return s.replace(/^<+/, "").replace(/>+$/, "").trim();
}

function isPlaceholderLine(line) {
  const raw = line.trim();
  if (!raw) return true;

  const inner = stripOuterAngleBrackets(raw).toLowerCase();

  if (OMITTED_INNER.has(inner)) return true;

  for (const re of PLACEHOLDER_LINE_RES) {
    if (re.test(raw) || re.test(inner)) return true;
  }

  return false;
}

/**
 * Removes system / media placeholder lines and collapses whitespace.
 */
export function cleanMessageBody(body) {
  const lines = body.split(/\r?\n/);
  const kept = [];
  for (const line of lines) {
    if (!isPlaceholderLine(line)) kept.push(line.trimEnd());
  }
  return kept
    .join("\n")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

/**
 * True if there is at least one letter, number, or emoji worth keeping for analysis.
 */
export function hasSubstantiveText(body) {
  const t = cleanMessageBody(body);
  if (!t) return false;
  if (/[\p{L}\p{N}]/u.test(t)) return true;
  if (/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u.test(t))
    return true;
  return false;
}

export function parseWhatsAppChat(rawText, username) {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const messages = [];

  let current = null;

  for (const line of lines) {
    let matched = false;
    for (const re of LINE_PATTERNS) {
      const m = line.match(re);
      if (m) {
        const sender = normalizeName(m[3]);
        const body = (m[4] ?? "").trim();
        current = {
          date: m[1],
          time: m[2],
          sender,
          body,
        };
        messages.push(current);
        matched = true;
        break;
      }
    }
    if (!matched && current && line.trim()) {
      current.body = `${current.body}\n${line}`.trim();
    }
  }

  const filtered = messages
    .filter((m) => namesMatch(username, m.sender))
    .map((m) => {
      const text = cleanMessageBody(m.body);
      return {
        text,
        sender: m.sender,
        at: `${m.date} ${m.time}`,
      };
    })
    .filter((m) => hasSubstantiveText(m.text));

  return {
    messages: filtered,
    totalParsed: messages.length,
  };
}
