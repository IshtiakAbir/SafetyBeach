import { useState } from "react";

// VITE_API_URL may end in /api (see frontend/.env.example) — strip it because paths below already include /api
const DEFAULT_API_BASE = import.meta.env.PROD ? "" : "http://localhost:5001";
const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).replace(/\/api\/?$/, "");
const BEACHES = ["Cox's Bazar", "Kuakata", "Saint Martin"];

export default function SubscribeForm() {
  const [email, setEmail] = useState("");
  const [locations, setLocations] = useState(["Cox's Bazar"]);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const toggleLocation = (beach) => {
    setLocations((prev) =>
      prev.includes(beach) ? prev.filter((b) => b !== beach) : [...prev, beach]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setIsError(false);

    if (!email.trim() || locations.length === 0) {
      setIsError(true);
      setMessage("Please enter an email and select at least one beach.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/feature2/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), beaches: locations }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Subscription failed");

      setMessage(data.message || "Subscribed to live weather alerts!");
      setEmail("");
    } catch (err) {
      setIsError(true);
      setMessage(err.message || "Could not subscribe. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: "#111c2d",
        border: "1px solid #1e3a5f",
        borderRadius: "12px",
        padding: "20px",
        boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
      }}
    >
      <h3 style={{ margin: "0 0 12px", fontSize: "18px", fontWeight: 700, color: "#ffffff" }}>
        Email Weather Alerts
      </h3>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "16px", marginBottom: "14px" }}>
        {BEACHES.map((beach) => (
          <label
            key={beach}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "14px",
              color: "#e2e8f0",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={locations.includes(beach)}
              onChange={() => toggleLocation(beach)}
              style={{ accentColor: "#0ea5e9", width: "16px", height: "16px" }}
            />
            {beach}
          </label>
        ))}
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          style={{
            flex: "1 1 240px",
            padding: "10px 14px",
            borderRadius: "8px",
            border: "1px solid #334155",
            background: "#0b1320",
            color: "#f8fafc",
            fontSize: "14px",
            outline: "none",
          }}
        />
        <button
          type="submit"
          disabled={submitting}
          style={{
            padding: "10px 20px",
            borderRadius: "8px",
            border: "none",
            background: "#0284c7",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "14px",
            cursor: submitting ? "not-allowed" : "pointer",
            opacity: submitting ? 0.7 : 1,
          }}
        >
          {submitting ? "Subscribing..." : "Subscribe"}
        </button>
      </div>

      {message && (
        <p style={{ marginTop: "12px", marginBottom: 0, fontSize: "14px", color: isError ? "#f87171" : "#4ade80" }}>
          {message}
        </p>
      )}
    </form>
  );
}
