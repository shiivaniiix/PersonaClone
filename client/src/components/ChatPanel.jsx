import { useEffect, useRef, useState } from "react";
import "./ChatPanel.css";

const CHAT_URL = "http://localhost:5000/chat";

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

function TypingIndicator() {
  return (
    <div className="chat-panel__row chat-panel__row--ai" aria-live="polite">
      <div className="chat-bubble chat-bubble--ai chat-bubble--typing">
        <span className="chat-bubble__dot" />
        <span className="chat-bubble__dot" />
        <span className="chat-bubble__dot" />
      </div>
    </div>
  );
}

export function ChatPanel({ sessionId, displayName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || typing || !sessionId) return;

    const history = buildHistory(messages);
    const userMsg = { id: crypto.randomUUID(), role: "user", text };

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
        },
      ]);
    } catch (err) {
      setError(err.message || "Chat failed");
    } finally {
      setTyping(false);
    }
  }

  return (
    <section className="chat-panel">
      <header className="chat-panel__head">
        <div className="chat-panel__avatar" aria-hidden>
          {(displayName || "?").slice(0, 1).toUpperCase()}
        </div>
        <div>
          <h2 className="chat-panel__title">{displayName || "Persona"}</h2>
          <p className="chat-panel__subtitle">
            {typing ? "Typing…" : "AI persona"}
          </p>
        </div>
      </header>

      <div className="chat-panel__scroll">
        {messages.length === 0 && !typing && (
          <p className="chat-panel__empty">Send a message to chat with the persona.</p>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === "user"
                ? "chat-panel__row chat-panel__row--user"
                : "chat-panel__row chat-panel__row--ai"
            }
          >
            <div
              className={
                m.role === "user"
                  ? "chat-bubble chat-bubble--user"
                  : "chat-bubble chat-bubble--ai"
              }
            >
              <p className="chat-bubble__text">{m.text}</p>
            </div>
          </div>
        ))}

        {typing && <TypingIndicator />}

        <div ref={bottomRef} />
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
        >
          Send
        </button>
      </form>
    </section>
  );
}
