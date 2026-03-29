import { randomUUID } from "node:crypto";

const sessions = new Map();

const TTL_MS = 1000 * 60 * 60 * 24;

export function createSession(payload) {
  const sessionId = randomUUID();
  sessions.set(sessionId, {
    ...payload,
    createdAt: Date.now(),
  });
  return sessionId;
}

export function getSession(sessionId) {
  const row = sessions.get(sessionId);
  if (!row) return null;
  if (Date.now() - row.createdAt > TTL_MS) {
    sessions.delete(sessionId);
    return null;
  }
  return row;
}
