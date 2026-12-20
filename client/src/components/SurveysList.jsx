// client/src/components/SurveysList.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

// Nota: No se importa SurveyCard porque el componente se auto-renderiza en la lista.

export function SurveysList() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [search, setSearch] = useState("");
  const [misIds, setMisIds] = useState(new Set());

  const IsAdminOrManager=
    (user?.rol && user.rol.toLowerCase() === "admin") ||
    user?.is_superuser ||
    user?.isStaff;

  // Criterios de filtrado del usuario actual (del token JWT)
  const currentAuthId = user?.id_usuario; // Asumo que el assigned_user usa el ID del Usuario de Negocio
  const currentRolName = user?.rol;
  const currentDeptoName = user?.departamento;

  useEffect(() => {
    loadSurveys();
  }, [IsAdminOrManager]); // Recargar si el estado de admin cambia

    async function loadSurveys() {
    try {
      const res = await api.get("surveys/");
      setSurveys(Array.isArray(res.data) ? res.data : []);

      // Los empleados solo ven las encuestas de sus destinatarios
      if (!IsAdminOrManager) {
        const rec = await api.get("recipients/");
        const ids = new Set(
          (Array.isArray(rec.data) ? rec.data : []).map((r) => r.survey)
        );
        setMisIds(ids);
      }
    } catch (e) {
      console.error("ERROR SURVEYS:", e.response?.data);
      setErr("No se pudieron cargar las encuestas.");
    } finally {
      setLoading(false);
    }
  }
  
  async function handleDeleteSurvey(id) {
    // ... (Lógica de eliminación mantenida)
    const confirmation = window.confirm(
      "¿Seguro que querés eliminar esta encuesta? Esta acción no se puede deshacer."
    );
    if (!confirmation) return;

    try {
      await api.delete(`surveys/${id}/`);
      setSurveys((prev) => prev.filter((s) => s.id !== id));
    } catch (e) {
      console.error(e);
      alert("No se pudo eliminar la encuesta.");
    }
  }  

    async function toggleStatus(s) {
    try {
      const res = await api.patch(`surveys/${s.id}/`, { status: !s.status });
      setSurveys((prev) =>
        prev.map((x) => (x.id === s.id ? { ...x, status: res.data.status } : x))
      );
    } catch (e) {
      console.error(e);
      alert("No se pudo cambiar el estado de la encuesta.");
    }
  }

  const formatDate = (iso) => {
    if (!iso) return "-";
    try {
      return new Date(iso).toLocaleDateString("es-AR");
    } catch {
      return iso;
    }
  };

    // 1. Visibilidad: admin ve todo; el empleado solo sus encuestas activas
    const visibleSurveys = IsAdminOrManager
    ? surveys
    : surveys.filter((s) => misIds.has(s.id) && s.status);
  
  // 2. Aplicar filtro de búsqueda
  const filtered = visibleSurveys.filter((s) => {
    const text = `${s.title || ""} ${s.description || ""}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: "2rem 1rem" }}>
      {/* HEADER */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <h1
          style={{
            fontSize: 24,
            margin: 0,
            fontWeight: 700,
            color: "#111827",
          }}
        >
          Encuestas
        </h1>

        {IsAdminOrManager&& (
          <button
            type="button"
            className="auth-btn"
            style={{ maxWidth: 200 }}
            onClick={() => navigate("/surveys/new")}
          >
            + Nueva encuesta
          </button>
        )}
      </div>

      {/* BUSCADOR */}
      <div style={{ marginBottom: 16 }}>
        <input
          className="auth-input"
          style={{ maxWidth: 320 }}
          placeholder="Buscar por título o descripción..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading && <div>Cargando encuestas...</div>}
      {err && <div style={{ color: "#dc2626", marginBottom: 8 }}>{err}</div>}

      {!loading && !err && filtered.length === 0 && (
        <div>
          No se encontraron encuestas {IsAdminOrManager? 'creadas' : 'asignadas'} con ese criterio.
        </div>
      )}

      {/* LISTA */}
      {!loading &&
        !err &&
        filtered.length > 0 &&
        filtered.map((s) => (
          <div
            key={s.id}
            style={{
              borderRadius: 12,
              padding: 16,
              background: "#ffffff",
              border: "1px solid #e5e7eb",
              marginBottom: 12,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              cursor: "pointer",
            }}
            onClick={() => navigate(`/surveys/${s.id}`)}
          >
            <div>
              {/* TÍTULO */}
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 600,
                  color: "#111827",
                }}
              >
                {s.title || "Encuesta sin título"}
              </div>

              {s.description && (
                <div
                  style={{
                    marginTop: 4,
                    fontSize: 14,
                    color: "#6b7280",
                  }}
                >
                  {s.description}
                </div>
              )}

              <div
                style={{
                  marginTop: 4,
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                Creada el {formatDate(s.created_at)}
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              {/* Interruptor activar/desactivar (solo admin) */}
              {IsAdminOrManager && (
                <>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!!s.status}
                    title={s.status ? "Desactivar encuesta" : "Activar encuesta"}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleStatus(s);
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      width: 44,
                      height: 24,
                      padding: 2,
                      borderRadius: 999,
                      border: "none",
                      cursor: "pointer",
                      background: s.status ? "#16a34a" : "#cbd5e1",
                      justifyContent: s.status ? "flex-end" : "flex-start",
                      alignSelf: "center",
                    }}
                  >
                    <span
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background: "#ffffff",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
                      }}
                    />
                  </button>
                  <span
                    style={{
                      alignSelf: "center",
                      fontSize: 12,
                      fontWeight: 600,
                      color: s.status ? "#16a34a" : "#6b7280",
                    }}
                  >
                    {s.status ? "Activa" : "Inactiva"}
                  </span>
                </>
              )}

              {/* Botón Ver Encuesta */}
              <button
                type="button"
                style={{
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  padding: "6px 12px",
                  fontSize: 12,
                  background: "#ffffff",
                  color: "#111827",
                  cursor: "pointer",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/surveys/${s.id}`);
                }}
              >
                Ver 
              </button>

              {IsAdminOrManager&& (
                <button
                  type="button"
                  style={{
                    borderRadius: 999,
                    border: "none",
                    padding: "6px 12px",
                    fontSize: 12,
                    background: "#ef4444",
                    color: "#ffffff",
                    cursor: "pointer",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteSurvey(s.id);
                  }}
                >
                  Eliminar
                </button>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}