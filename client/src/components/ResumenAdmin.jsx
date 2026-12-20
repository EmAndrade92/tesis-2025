// client/src/components/ResumenAdmin.jsx
import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function ResumenAdmin() {
  const { user } = useAuth();
  const esAdmin =
    (user?.rol || "").toLowerCase().startsWith("admin") ||
    user?.isSuperuser === true ||
    user?.is_superuser === true;

  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!esAdmin) return;
    let cancelado = false;

    api
      .get("reports/resumen/")
      .then((res) => {
        if (!cancelado) setData(res.data);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelado) setErr("No se pudo cargar el resumen.");
      });

    return () => {
      cancelado = true;
    };
  }, [esAdmin]);

  if (!esAdmin) return null;

  const tarjeta = (titulo, valor, color) => (
    <div
      style={{
        flex: "1 1 160px",
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 10,
        padding: 14,
      }}
    >
      <div style={{ fontSize: 12, color: "#6b7280" }}>{titulo}</div>
      <div style={{ fontSize: 22, fontWeight: 700, color: color || "#111827" }}>
        {valor}
      </div>
    </div>
  );

  const thStyle = {
    textAlign: "left",
    padding: "8px 10px",
    fontSize: 11,
    textTransform: "uppercase",
    color: "#6b7280",
    fontWeight: 600,
  };
  const tdStyle = { padding: "8px 10px", fontSize: 13, color: "#111827" };

  return (
    <div
      style={{
        background: "#f9fafb",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
        color: "#111827",
      }}
    >
      <h2 style={{ fontSize: 18, margin: "0 0 12px", color: "#111827" }}>
        Resumen del sistema
      </h2>

      {err && <div style={{ color: "#dc2626" }}>{err}</div>}
      {!data && !err && <div style={{ color: "#6b7280" }}>Cargando resumen...</div>}

      {data && (
        <>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
            {tarjeta("Encuestas activas", `${data.encuestas_activas} de ${data.encuestas_total}`)}
            {tarjeta("Envíos completados", `${data.envios_completados} de ${data.envios_total}`, "#16a34a")}
            {tarjeta("Envíos pendientes", data.envios_pendientes, "#d97706")}
            {tarjeta("Usuarios pendientes de aprobación", data.usuarios_pendientes, "#dc2626")}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", background: "#ffffff" }}>
            <thead style={{ background: "#f3f4f6" }}>
              <tr>
                <th style={thStyle}>Encuesta</th>
                <th style={thStyle}>Enviadas</th>
                <th style={thStyle}>Completadas</th>
                <th style={thStyle}>Pendientes</th>
                <th style={thStyle}>Avance</th>
              </tr>
            </thead>
            <tbody>
              {data.por_encuesta.length === 0 && (
                <tr>
                  <td style={tdStyle} colSpan={5}>Todavía no hay encuestas.</td>
                </tr>
              )}
              {data.por_encuesta.map((e) => (
                <tr key={e.id} style={{ borderTop: "1px solid #e5e7eb" }}>
                  <td style={tdStyle}>
                    {e.title} {!e.activa && <span style={{ color: "#6b7280" }}>(inactiva)</span>}
                  </td>
                  <td style={tdStyle}>{e.enviadas}</td>
                  <td style={tdStyle}>{e.completadas}</td>
                  <td style={tdStyle}>{e.pendientes}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 8, background: "#e5e7eb", borderRadius: 999 }}>
                        <div
                          style={{
                            width: `${e.porcentaje}%`,
                            height: "100%",
                            background: "#16a34a",
                            borderRadius: 999,
                          }}
                        />
                      </div>
                      <span style={{ width: 40, textAlign: "right" }}>{e.porcentaje}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}