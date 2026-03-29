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

function normalizeName(name) {
  return name.replace(/\u200e|\u200f/g, "").trim();
}

function namesMatch(target, candidate) {
  const a = target.trim().toLowerCase();
  const b = candidate.trim().toLowerCase();
  return a === b || b.includes(a) || a.includes(b);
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

  const filtered = messages.filter((m) => namesMatch(username, m.sender));

  return {
    messages: filtered.map((m) => ({
      text: m.body,
      sender: m.sender,
      at: `${m.date} ${m.time}`,
    })),
    totalParsed: messages.length,
  };
}
