// client/src/components/AsignarUsuariosPanel.jsx
import { useEffect, useMemo, useState } from "react";
import api from "../api/api";
import { getUsersList } from "../api/accounts.api";

export default function AsignarUsuariosPanel({ surveyId, asignaciones = [], onAsignado }) {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [seleccion, setSeleccion] = useState(new Set());
  const [saving, setSaving] = useState(false);

  const [fNombre, setFNombre] = useState("");
  const [fDepto, setFDepto] = useState("");
  const [fSeccion, setFSeccion] = useState("");
  const [fRol, setFRol] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await getUsersList();
        setUsuarios(Array.isArray(res.data) ? res.data : []);
      } catch (e) {
        console.error(e);
        setErr("No se pudo cargar la nómina.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // IDs de auth.User que ya tienen una asignación directa a esta encuesta
  const yaAsignados = useMemo(
    () => new Set(asignaciones.filter((a) => a.assigned_user).map((a) => a.assigned_user)),
    [asignaciones]
  );

  const opciones = (campo) =>
    [...new Set(usuarios.map((u) => u[campo]).filter((v) => v && v !== "-"))].sort();

  const filtrados = usuarios.filter((u) => {
    const texto = `${u.nombre || ""} ${u.apellido || ""} ${u.user?.username || ""}`.toLowerCase();
    return (
      (!fNombre || texto.includes(fNombre.toLowerCase())) &&
      (!fDepto || u.departamento_nombre === fDepto) &&
      (!fSeccion || u.seccion_nombre === fSeccion) &&
      (!fRol || u.rol_nombre === fRol)
    );
  });

  const disponibles = filtrados.filter((u) => u.user?.id && !yaAsignados.has(u.user.id));
  const todosMarcados =
    disponibles.length > 0 && disponibles.every((u) => seleccion.has(u.user.id));

  function toggle(authId) {
    setSeleccion((prev) => {
      const n = new Set(prev);
      if (n.has(authId)) n.delete(authId);
      else n.add(authId);
      return n;
    });
  }

  function marcarVisibles() {
    setSeleccion((prev) => {
      const n = new Set(prev);
      disponibles.forEach((u) => {
        if (todosMarcados) n.delete(u.user.id);
        else n.add(u.user.id);
      });
      return n;
    });
  }

  async function asignarSeleccionados() {
    if (seleccion.size === 0) {
      setErr("Seleccioná al menos un usuario.");
      return;
    }
    setSaving(true);
    setErr("");
    const fallidos = [];
    for (const authId of seleccion) {
      try {
        await api.post("assignments/", { survey: surveyId, assigned_user: authId });
      } catch (e) {
        console.error(e.response?.data);
        fallidos.push(authId);
      }
    }
    setSeleccion(new Set(fallidos));
    if (fallidos.length) setErr(`No se pudo asignar a ${fallidos.length} usuario(s).`);
    setSaving(false);
    if (onAsignado) onAsignado();
  }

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
    color: "#6b7280",
    fontWeight: 600,
  };
  const tdStyle = { padding: "8px 10px", fontSize: 13, color: "#111827" };

  if (loading) return <div style={{ color: "#111827" }}>Cargando nómina...</div>;

  return (
    <div style={{ marginTop: 24, color: "#111827" }}>
      <h2 style={{ fontSize: 18, margin: "0 0 12px", color: "#111827" }}>
        Asignar a usuarios
      </h2>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        <input
          style={inputStyle}
          placeholder="Buscar por nombre o usuario..."
          value={fNombre}
          onChange={(e) => setFNombre(e.target.value)}
        />
        <select style={inputStyle} value={fDepto} onChange={(e) => setFDepto(e.target.value)}>
          <option value="">Todos los departamentos</option>
          {opciones("departamento_nombre").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select style={inputStyle} value={fSeccion} onChange={(e) => setFSeccion(e.target.value)}>
          <option value="">Todas las secciones</option>
          {opciones("seccion_nombre").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select style={inputStyle} value={fRol} onChange={(e) => setFRol(e.target.value)}>
          <option value="">Todos los roles</option>
          {opciones("rol_nombre").map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </div>

      {err && <div style={{ color: "#dc2626", marginBottom: 8 }}>{err}</div>}

      <table style={{ width: "100%", borderCollapse: "collapse", background: "#ffffff" }}>
        <thead style={{ background: "#f9fafb" }}>
          <tr>
            <th style={thStyle}>
              <input type="checkbox" checked={todosMarcados} onChange={marcarVisibles} />
            </th>
            <th style={thStyle}>Nombre</th>
            <th style={thStyle}>Usuario</th>
            <th style={thStyle}>Departamento</th>
            <th style={thStyle}>Sección</th>
            <th style={thStyle}>Rol</th>
            <th style={thStyle}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {filtrados.length === 0 && (
            <tr>
              <td style={tdStyle} colSpan={7}>No hay usuarios con esos filtros.</td>
            </tr>
          )}
          {filtrados.map((u) => {
            const authId = u.user?.id;
            const asignado = authId && yaAsignados.has(authId);
            return (
              <tr key={u.id_usuario} style={{ borderTop: "1px solid #e5e7eb" }}>
                <td style={tdStyle}>
                  <input
                    type="checkbox"
                    disabled={!authId || asignado}
                    checked={!!authId && seleccion.has(authId)}
                    onChange={() => toggle(authId)}
                  />
                </td>
                <td style={tdStyle}>{`${u.nombre || ""} ${u.apellido || ""}`.trim()}</td>
                <td style={tdStyle}>{u.user?.username || "-"}</td>
                <td style={tdStyle}>{u.departamento_nombre || "-"}</td>
                <td style={tdStyle}>{u.seccion_nombre || "-"}</td>
                <td style={tdStyle}>{u.rol_nombre || "-"}</td>
                <td style={{ ...tdStyle, color: asignado ? "#16a34a" : "#6b7280", fontWeight: 600 }}>
                  {asignado ? "Ya asignada" : "Sin asignar"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <button
        type="button"
        onClick={asignarSeleccionados}
        disabled={saving || seleccion.size === 0}
        style={{
          marginTop: 12,
          padding: "8px 16px",
          borderRadius: 8,
          border: "none",
          background: seleccion.size === 0 ? "#cbd5e1" : "#4f46e5",
          color: "#ffffff",
          fontWeight: 600,
          cursor: seleccion.size === 0 ? "default" : "pointer",
        }}
      >
        {saving ? "Asignando..." : `Asignar seleccionados (${seleccion.size})`}
      </button>
    </div>
  );
}