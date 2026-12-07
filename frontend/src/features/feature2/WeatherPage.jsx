import { useCallback, useEffect, useState } from "react";
import SubscribeForm from "./SubscribeForm";

// VITE_API_URL may end in /api (see frontend/.env.example) — strip it because paths below already include /api
const DEFAULT_API_BASE = import.meta.env.PROD ? "" : "http://localhost:5001";
const API_BASE = (import.meta.env.VITE_API_URL || DEFAULT_API_BASE).replace(/\/api\/?$/, "");
const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

export default function WeatherPage() {
  const [weather, setWeather] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [error, setError] = useState("");

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    setError("");
    try {
      const [wRes, aRes] = await Promise.all([
        fetch(`${API_BASE}/api/feature2/weather`),
        fetch(`${API_BASE}/api/feature2/alerts`),
      ]);
      const wJson = await wRes.json();
      const aJson = await aRes.json();

      setWeather(Array.isArray(wJson.data) ? wJson.data : []);
      setAlerts(Array.isArray(aJson.data) ? aJson.data : []);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError("Failed to load live beach weather.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(false), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "0", color: "#f8fafc" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
        }}
      >
        <div>
          <h2 style={{ fontSize: "24px", fontWeight: 700, margin: 0, color: "#ffffff" }}>
            Live Beach Weather &amp; Alerts
          </h2>
          {lastUpdated && (
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#94a3b8" }}>
              Last updated: {lastUpdated} (auto-refreshes every 5 min)
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => fetchData(true)}
          disabled={refreshing}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "1px solid #1e3a5f",
            background: "#0284c7",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "13px",
            cursor: refreshing ? "not-allowed" : "pointer",
            opacity: refreshing ? 0.7 : 1,
          }}
        >
          {refreshing ? "Refreshing..." : "Refresh Now"}
        </button>
      </div>

      {loading && <p style={{ color: "#94a3b8" }}>Loading live beach weather...</p>}
      {error && <p style={{ color: "#f87171" }}>{error}</p>}

      {alerts.length > 0 && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            borderRadius: "12px",
            padding: "16px",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ margin: "0 0 8px", fontSize: "16px", color: "#fca5a5" }}>
            Active Weather Alerts
          </h3>
          {alerts.map((alert) => (
            <p key={alert._id} style={{ margin: "4px 0", fontSize: "14px", color: "#fecaca" }}>
              <strong>{alert.location}:</strong> {alert.message || alert.type}
            </p>
          ))}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        {weather.map((item) => (
          <div
            key={item._id || item.location}
            style={{
              background: "#111c2d",
              border: "1px solid #1e3a5f",
              borderRadius: "12px",
              padding: "20px",
              boxShadow: "0 4px 14px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "#38bdf8" }}>
                {item.location}
              </h3>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  padding: "4px 10px",
                  borderRadius: "999px",
                  background: "rgba(56, 189, 248, 0.15)",
                  color: "#7dd3fc",
                }}
              >
                {item.condition}
              </span>
            </div>

            <div style={{ display: "grid", gap: "8px", fontSize: "14px", color: "#cbd5e1" }}>
              <div><strong style={{ color: "#f8fafc" }}>Temperature:</strong> {item.temperature} °C</div>
              <div><strong style={{ color: "#f8fafc" }}>Humidity:</strong> {item.humidity}%</div>
              <div><strong style={{ color: "#f8fafc" }}>Wind Speed:</strong> {item.windSpeed} km/h</div>
              <div><strong style={{ color: "#f8fafc" }}>Rainfall:</strong> {item.rainfall} mm</div>
            </div>
          </div>
        ))}
      </div>

      <SubscribeForm />
    </div>
  );
}
