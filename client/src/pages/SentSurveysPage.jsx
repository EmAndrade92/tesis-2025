// client/src/pages/SentSurveysPage.jsx
import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function SentSurveysPage() {
  const { user } = useAuth();
  const esAdmin =
    (user?.rol || "").toLowerCase().startsWith("admin") ||
    user?.isSuperuser === true ||
    user?.is_superuser === true;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const [fEncuesta, setFEncuesta] = useState("");
  const [fUsuario, setFUsuario] = useState("");
  const [fDepto, setFDepto] = useState("");
  const [fRol, setFRol] = useState("");
  const [fSeccion, setFSeccion] = useState("");

  useEffect(() => {
    if (!esAdmin) {
      setLoading(false);
      return;
    }
    load();
  }, [esAdmin]);

  async function load() {
    setLoading(true);
    setErr("");
    try {
      const res = await api.get("recipients/");
      setItems(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error(e);
      setErr("No se pudieron cargar las encuestas enviadas.");
    } finally {
      setLoading(false);
    }
  }

  const opciones = (campo) =>
    [...new Set(items.map((r) => r[campo]).filter((v) => v && v !== "-"))].sort();

  const coincide = (valor, filtro) =>
    !filtro || (valor || "").toLowerCase().includes(filtro.toLowerCase());

  const filtrados = items.filter(
    (r) =>
      coincide(r.survey_title, fEncuesta) &&
      coincide(r.usuario_nombre, fUsuario) &&
      (!fDepto || r.departamento === fDepto) &&
      (!fRol || r.rol === fRol) &&
      (!fSeccion || r.seccion === fSeccion)
  );

  const inputStyle = {
    padding: "6px 10px",
    borderRadius: 8,
    border: "1px solid #d1d5db",
    fontSize: 13,
    background: "#ffffff",
    color: "#111827",
    minWidth: 150,
  };

  const thStyle = {
    textAlign: "left",
    padding: "8px 10px",
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "#6b7280",
    fontWeight: 600,
  };

  const tdStyle = {
    padding: "8px 10px",
    fontSize: 13,
    color: "#111827",
  };

  if (!esAdmin) {
    return (
      <div style={{ padding: 24, color: "#111827" }}>
        Esta sección es solo para administradores.
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem 1rem", color: "#111827" }}>
      <h1 style={{ fontSize: 24, margin: "0 0 16px", fontWeight: 700, color: "#111827" }}>
        Encuestas enviadas
      </h1>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
        <input
          style={inputStyle}
          placeholder="Buscar encuesta..."
          value={fEncuesta}
          onChange={(e) => setFEncuesta(e.target.value)}
        />
        <input
          style={inputStyle}
          placeholder="Buscar usuario..."
          value={fUsuario}
          onChange={(e) => setFUsuario(e.target.value)}
        />
        <select style={inputStyle} value={fDepto} onChange={(e) => setFDepto(e.target.value)}>
          <option value="">Todos los departamentos</option>
          {opciones("departamento").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select style={inputStyle} value={fRol} onChange={(e) => setFRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {opciones("rol").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select style={inputStyle} value={fSeccion} onChange={(e) => setFSeccion(e.target.value)}>
          <option value="">Todas las secciones</option>
          {opciones("seccion").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {loading && <div>Cargando...</div>}
      {err && <div style={{ color: "#dc2626" }}>{err}</div>}

      {!loading && !err && (
        <table style={{ width: "100%", borderCollapse: "collapse", background: "#ffffff" }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={thStyle}>Encuesta</th>
              <th style={thStyle}>Usuario</th>
              <th style={thStyle}>Departamento</th>
              <th style={thStyle}>Rol</th>
              <th style={thStyle}>Sección</th>
            </tr>
          </thead>
          <tbody>
            {filtrados.length === 0 && (
              <tr>
                <td style={tdStyle} colSpan={5}>No hay envíos con esos filtros.</td>
              </tr>
            )}
            {filtrados.map((r) => (
              <tr key={r.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                <td style={tdStyle}>{r.survey_title}</td>
                <td style={tdStyle}>{r.usuario_nombre}</td>
                <td style={tdStyle}>{r.departamento}</td>
                <td style={tdStyle}>{r.rol}</td>
                <td style={tdStyle}>{r.seccion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}