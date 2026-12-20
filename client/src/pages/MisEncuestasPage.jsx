// client/src/pages/MisEncuestasPage.jsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";

export default function MisEncuestasPage() {
  const nav = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState("pendientes");

  useEffect(() => {
    let cancelado = false;

    async function load() {
      setLoading(true);
      setErr("");
      try {
        const res = await api.get("recipients/");
        if (!cancelado) setItems(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        console.error(e);
        if (!cancelado) setErr("No se pudieron cargar tus encuestas.");
      } finally {
        if (!cancelado) setLoading(false);
      }
    }

    load();
    return () => {
      cancelado = true;
    };
  }, []);

  const pendientes = useMemo(() => items.filter((r) => !r.completed), [items]);
  const completadas = useMemo(() => items.filter((r) => r.completed), [items]);
  const lista = tab === "pendientes" ? pendientes : completadas;

  const formatFecha = (f) => (f ? new Date(f).toLocaleDateString("es-AR") : "");

  const tabStyle = (activa) => ({
    padding: "8px 14px",
    marginRight: 8,
    border: "1px solid #cbd5e1",
    borderRadius: 6,
    background: activa ? "#2563eb" : "#fff",
    color: activa ? "#fff" : "#1e293b",
    cursor: "pointer",
  });

  return (
    <div style={{ maxWidth: 800, margin: "0 auto", padding: 16 }}>
      <h2>Mis encuestas</h2>

      <div style={{ marginBottom: 16 }}>
        <button style={tabStyle(tab === "pendientes")} onClick={() => setTab("pendientes")}>
          Pendientes ({pendientes.length})
        </button>
        <button style={tabStyle(tab === "completadas")} onClick={() => setTab("completadas")}>
          Completadas ({completadas.length})
        </button>
      </div>

      {loading && <div>Cargando encuestas...</div>}
      {err && <div style={{ color: "#dc2626", marginBottom: 8 }}>{err}</div>}

      {!loading && !err && lista.length === 0 && (
        <div style={{ color: "#64748b" }}>
          {tab === "pendientes"
            ? "No tenés encuestas pendientes. ¡Todo al día!"
            : "Todavía no completaste ninguna encuesta."}
        </div>
      )}

      {!loading &&
        !err &&
        lista.map((r) => (
          <div
            key={r.id}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: 12,
              marginBottom: 10,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div>
              <strong>{r.survey_title || `Encuesta #${r.survey}`}</strong>
              <div style={{ fontSize: 13, color: "#64748b" }}>
                Recibida: {formatFecha(r.sent_at)}
                {r.completed && r.completed_at && ` · Completada: ${formatFecha(r.completed_at)}`}
              </div>
            </div>

            {r.completed ? (
              <span style={{ color: "#16a34a", fontWeight: 600 }}>Completada ✓</span>
            ) : r.survey_active ? (
              <button onClick={() => nav(`/surveys/${r.survey}`)}>Responder</button>
            ) : (
              <span style={{ color: "#64748b" }}>No disponible</span>
            )}
          </div>
        ))}
    </div>
  );
}