import { useState } from "react";
import { ChatPanel } from "../components/ChatPanel.jsx";
import "./UploadPage.css";

const UPLOAD_URL = "http://localhost:5000/upload";

export function UploadPage() {
  const [username, setUsername] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!file || !username.trim()) {
      setError("Select a .txt file and enter a username.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("username", username.trim());

    setLoading(true);
    try {
      const res = await fetch(UPLOAD_URL, {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setResult(data);
    } catch (err) {
      setError(err.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  const profile = result?.personalityProfile;

  return (
    <div className="upload-page">
      <header className="upload-page__header">
        <h1>PersonaClone</h1>
        <p>Upload a WhatsApp export (.txt) and a username to build a personality profile.</p>
      </header>

      <form className="upload-form" onSubmit={handleSubmit}>
        <label className="upload-form__field">
          <span>Username (as in the chat)</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. Alex"
            autoComplete="off"
            disabled={loading}
          />
        </label>

        <label className="upload-form__field">
          <span>Chat file</span>
          <input
            type="file"
            accept=".txt,text/plain"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            disabled={loading}
          />
        </label>

        {file && (
          <p className="upload-form__file-name">{file.name}</p>
        )}

        {error && <p className="upload-form__error">{error}</p>}

        <button type="submit" className="upload-form__submit" disabled={loading}>
          {loading ? "Uploading…" : "Upload"}
        </button>
      </form>

      {result?.sessionId && result?.username && (
        <ChatPanel sessionId={result.sessionId} displayName={result.username} />
      )}

      {result && profile && (
        <section className="profile-panel" aria-live="polite">
          <h2>Personality profile</h2>
          {result.stats && (
            <p className="profile-panel__meta">
              Matched {result.stats.matchedMessages} messages (of{" "}
              {result.stats.totalParsedMessages} in file)
              {result.sessionId && (
                <>
                  {" "}
                  · session <code>{result.sessionId.slice(0, 8)}…</code>
                </>
              )}
            </p>
          )}
          <pre className="profile-panel__json">
            {JSON.stringify(profile, null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}
