import { getSession } from "../services/sessionStore.service.js";
import { generateReply } from "../services/openai.service.js";
import { computeCloneAccuracy } from "../services/cloneAccuracy.service.js";

export async function chat(req, res, next) {
  try {
    const { message, sessionId, history } = req.body || {};

    if (!sessionId || typeof sessionId !== "string") {
      res.status(400).json({ error: "sessionId is required (from /upload)" });
      return;
    }

    if (!message || typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "message is required" });
      return;
    }

    const session = getSession(sessionId);
    if (!session) {
      res.status(404).json({ error: "Session expired or invalid. Upload again." });
      return;
    }

    const reply = await generateReply({
      personalityProfile: session.personalityProfile,
      displayName: session.username,
      userMessage: message.trim(),
      history: Array.isArray(history) ? history.slice(-10) : [],
    });

    const timestamp = new Date().toISOString();
    const accuracy = computeCloneAccuracy(reply, session.personalityProfile);

    res.json({
      reply,
      timestamp,
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      accuracy,
    });
  } catch (err) {
    next(err);
  }
}
