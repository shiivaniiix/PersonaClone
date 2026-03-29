import { parseWhatsAppChat } from "../services/whatsappParser.service.js";
import { buildPersonalityProfile } from "../services/personalityEngine.service.js";
import { createSession } from "../services/sessionStore.service.js";

export async function uploadChat(req, res, next) {
  try {
    if (!req.file?.buffer) {
      res.status(400).json({ error: "Missing chat file (field name: file)" });
      return;
    }

    const username =
      req.body?.username?.trim() ||
      req.body?.userName?.trim() ||
      "";

    if (!username) {
      res.status(400).json({ error: "username is required" });
      return;
    }

    const text = req.file.buffer.toString("utf8");
    const { messages, totalParsed } = parseWhatsAppChat(text, username);

    if (messages.length === 0) {
      res.status(422).json({
        error:
          "No messages found for that username. Check spelling and export format.",
        totalParsedMessages: totalParsed,
        matchedMessages: 0,
      });
      return;
    }

    const personalityProfile = buildPersonalityProfile(messages);

    const sessionId = createSession({
      username,
      personalityProfile,
      messagesSample: messages.slice(-40).map((m) => m.text),
    });

    res.json({
      sessionId,
      username,
      personalityProfile,
      stats: {
        totalParsedMessages: totalParsed,
        matchedMessages: messages.length,
      },
    });
  } catch (err) {
    next(err);
  }
}
