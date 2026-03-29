import { useLayoutEffect, useRef, useState } from "react";
import "./ChatPanel.css";

const CHAT_URL = "http://localhost:5000/chat";

const WA_BG =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Cg fill='%23182229' fill-opacity='0.4'%3E%3Cpath d='M0 0h40v40H0zM40 40h40v40H40z'/%3E%3C/g%3E%3C/svg%3E\")";

function buildHistory(messages) {
  const pairs = [];
  for (let i = 0; i < messages.length - 1; i += 1) {
    const a = messages[i];
    const b = messages[i + 1];
    if (a.role === "user" && b.role === "assistant") {
      pairs.push({ user: a.text, assistant: b.text });
    }
  }
  return pairs;
}

function formatTime(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function TypingIndicator({ aiInitial }) {
  return (
    <div className="chat-msg chat-msg--ai" aria-live="polite">
      <div className="chat-msg__avatar chat-msg__avatar--ai" aria-hidden>
        {aiInitial}
      </div>
      <div className="chat-msg__col">
        <div className="chat-bubble chat-bubble--ai chat-bubble--typing">
          <span className="chat-bubble__typing-text">typing...</span>
          <div className="chat-bubble__dots" aria-hidden>
            <span className="chat-bubble__dot" />
            <span className="chat-bubble__dot" />
            <span className="chat-bubble__dot" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChatPanel({ sessionId, displayName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef(null);

  const aiInitial = (displayName || "?").slice(0, 1).toUpperCase();
  const userInitial = "U";

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || typing || !sessionId) return;

    const history = buildHistory(messages);
    const now = new Date().toISOString();
    const userMsg = {
      id: crypto.randomUUID(),
      role: "user",
      text,
      at: now,
    };

    setMessages((m) => [...m, userMsg]);
    setInput("");
    setTyping(true);
    setError("");

    try {
      const res = await fetch(CHAT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message: text, history }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Chat failed (${res.status})`);
      }
      setMessages((m) => [
        ...m,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply ?? "",
          at: data.timestamp || new Date().toISOString(),
          accuracy: data.accuracy ?? null,
        },
      ]);
    } catch (err) {
      setError(err.message || "Chat failed");
    } finally {
      setTyping(false);
    }
  }

  return (
    <section className="chat-panel wa-theme">
      <header className="chat-panel__head">
        <span className="chat-panel__back" aria-hidden>
          ←
        </span>
        <div className="chat-panel__avatar chat-panel__avatar--header" aria-hidden>
          {aiInitial}
        </div>
        <div className="chat-panel__head-text">
          <h2 className="chat-panel__title">{displayName || "Persona"}</h2>
          <p className="chat-panel__subtitle">
            {typing ? "typing..." : "online"}
          </p>
        </div>
      </header>

      <div
        className="chat-panel__scroll"
        ref={scrollRef}
        style={{ backgroundImage: WA_BG }}
      >
        {messages.length === 0 && !typing && (
          <p className="chat-panel__empty">Send a message to chat with the persona.</p>
        )}

        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="chat-msg chat-msg--user">
              <div className="chat-msg__col chat-msg__col--user">
                <div className="chat-bubble chat-bubble--user">
                  <p className="chat-bubble__text">{m.text}</p>
                  <time className="chat-bubble__time" dateTime={m.at}>
                    {formatTime(m.at)}
                  </time>
                </div>
              </div>
              <div className="chat-msg__avatar chat-msg__avatar--user" aria-hidden>
                {userInitial}
              </div>
            </div>
          ) : (
            <div key={m.id} className="chat-msg chat-msg--ai">
              <div className="chat-msg__avatar chat-msg__avatar--ai" aria-hidden>
                {aiInitial}
              </div>
              <div className="chat-msg__col">
                <div className="chat-bubble chat-bubble--ai">
                  <p className="chat-bubble__text">{m.text}</p>
                  <time className="chat-bubble__time" dateTime={m.at}>
                    {formatTime(m.at)}
                  </time>
                </div>
                {m.accuracy != null && (
                  <div className="chat-accuracy" aria-label="Clone accuracy score">
                    <span
                      className={`chat-accuracy__badge chat-accuracy__badge--${
                        m.accuracy.scorePercent >= 75
                          ? "high"
                          : m.accuracy.scorePercent >= 50
                            ? "mid"
                            : "low"
                      }`}
                    >
                      Clone match {m.accuracy.scorePercent}%
                    </span>
                    <span className="chat-accuracy__breakdown">
                      Words {m.accuracy.breakdown?.words ?? "—"}% · Emoji{" "}
                      {m.accuracy.breakdown?.emoji ?? "—"}% · Length{" "}
                      {m.accuracy.breakdown?.length ?? "—"}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          )
        )}

        {typing && <TypingIndicator aiInitial={aiInitial} />}
      </div>

      {error && <p className="chat-panel__error">{error}</p>}

      <form className="chat-panel__composer" onSubmit={handleSend}>
        <input
          type="text"
          className="chat-panel__input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message"
          autoComplete="off"
          disabled={typing}
          aria-label="Message"
        />
        <button
          type="submit"
          className="chat-panel__send"
          disabled={typing || !input.trim()}
          aria-label="Send"
        >
          <span className="chat-panel__send-icon" aria-hidden>
            ➤
          </span>
        </button>
      </form>
    </section>
  );
}
