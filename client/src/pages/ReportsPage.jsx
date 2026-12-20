// client/src/pages/ReportsPage.jsx
import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import ResumenAdmin from "../components/ResumenAdmin";

export default function ReportsPage() {
  const { user } = useAuth();
  const esAdmin =
    (user?.rol || "").toLowerCase().startsWith("admin") ||
    user?.isSuperuser === true ||
    user?.is_superuser === true;

  const [surveys, setSurveys] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!esAdmin) {
      setLoading(false);
      return;
    }
    loadData();
  }, [esAdmin]);

  async function loadData() {
    setErr("");
    setLoading(true);
    try {
      const [surveysRes, answersRes] = await Promise.all([
        api.get("surveys/"),
        api.get("answers/"),
      ]);
      setSurveys(Array.isArray(surveysRes.data) ? surveysRes.data : []);
      setAnswers(Array.isArray(answersRes.data) ? answersRes.data : []);
    } catch (e) {
      console.error(e);
      setErr("No se pudieron cargar los reportes.");
    } finally {
      setLoading(false);
    }
  }

  if (!esAdmin) {
    return (
      <div style={{ padding: 24 }}>
        Solo los usuarios administradores pueden ver los reportes.
      </div>
    );
  }

  const totalSurveys = surveys.length;
  const totalAnswers = answers.length;
  const totalPeople = new Set(
    answers.filter((a) => a.user != null).map((a) => a.user)
  ).size;

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <h1
        style={{
          fontSize: 24,
          marginTop: 0,
          marginBottom: 16,
          fontWeight: 700,
          color: "#111827",
        }}
      >
        Reportes de encuestas
      </h1>

      {/* KPIs generales */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <MiniKpi label="Encuestas creadas" value={totalSurveys} />
        <MiniKpi label="Respuestas registradas" value={totalAnswers} />
        <MiniKpi label="Personas participantes" value={totalPeople} />
      </div>

      {loading && <div>Cargando reportes...</div>}
      {err && <div style={{ color: "#dc2626", marginBottom: 12 }}>{err}</div>}

      {/* Resumen por encuesta, con avance */}
      {!loading && !err && <ResumenAdmin />}
    </div>
  );
}

function MiniKpi({ label, value }) {
  return (
    <div
      style={{
        borderRadius: 12,
        border: "1px solid #e5e7eb",
        padding: 16,
        background: "#ffffff",
      }}
    >
      <div
        style={{
          fontSize: 12,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          color: "#6b7280",
          marginBottom: 4,
        }}
      >
        {label}
      </div>
      <div style={{ fontSize: 20, fontWeight: 700, color: "#111827" }}>
        {value}
      </div>
    </div>
  );
}