// client/src/pages/UsersAdminPage.jsx
import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function UsersAdminPage() {
  const { user } = useAuth();

  const [usuarios, setUsuarios] = useState([]);
  const [departamentos, setDepartamentos] = useState([]);
  const [roles, setRoles] = useState([]);
  const [secciones, setSecciones] = useState([]);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);

  // MODO EDICIÓN GLOBAL
  const [editMode, setEditMode] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [draftDept, setDraftDept] = useState({}); // { [id_usuario]: id_departamento }
  const [draftRol, setDraftRol] = useState({}); // { [id_usuario]: id_rol }
  const [draftSeccion, setDraftSeccion] = useState({}); // { [id_usuario]: id_seccion }

  const IsAdminOrManager=
    (user?.rol && user.rol.toLowerCase() === "admin") ||
    user?.is_superuser ||
    user?.isStaff;

  useEffect(() => {
    if (!IsAdminOrManager) return;
    loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [IsAdminOrManager]);

  async function loadInitialData() {
    setErr("");
    setLoading(true);
    try {
      const [usersRes, deptRes, rolesRes, seccionesRes] = await Promise.all([
        api.get("accounts/usuarios/"),
        api.get("accounts/departamentos/"), // ajustá si tu endpoint se llama distinto
        api.get("accounts/roles/"),         // idem
        api.get("accounts/secciones/"),     // idem
      ]);

      const users = Array.isArray(usersRes.data) ? usersRes.data : [];
      setUsuarios(users);
      setDepartamentos(Array.isArray(deptRes.data) ? deptRes.data : []);
      setRoles(Array.isArray(rolesRes.data) ? rolesRes.data : []);
      setSecciones(Array.isArray(seccionesRes.data) ? seccionesRes.data : []);


      // si estamos en modo edición, refrescamos los borradores
      if (editMode) {
        const newDraftDept = {};
        const newDraftRol = {};
        const newDraftSeccion = {};
        users.forEach((u) => {
          newDraftDept[u.id_usuario] =
            u.id_departamento_data?.id ?? u.id_departamento ?? "";
          newDraftRol[u.id_usuario] = u.id_rol_data?.id ?? u.id_rol ?? "";
        });
        setDraftDept(newDraftDept);
        setDraftRol(newDraftRol);
      }
    } catch (e) {
      console.error(e);
      setErr("No se pudo cargar la lista de usuarios.");
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(u) {
    setBusyId(u.id_usuario);
    setErr("");
    try {
      await api.post(`accounts/usuarios/${u.id_usuario}/approve/`);
      await loadInitialData();
    } catch (e) {
      console.error(e);
      setErr("Error al aprobar el usuario.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(u) {
    setBusyId(u.id_usuario);
    setErr("");
    try {
      const isActive = u.user?.is_active;
      const url = isActive
        ? `accounts/usuarios/${u.id_usuario}/deactivate/`
        : `accounts/usuarios/${u.id_usuario}/reactivate/`;
      await api.post(url);
      await loadInitialData();
    } catch (e) {
      console.error(e);
      setErr("Error al cambiar el estado del usuario.");
    } finally {
      setBusyId(null);
    }
  }

  // ----- MODO EDICIÓN GLOBAL -----

  function enterEditMode() {
    const newDraftDept = {};
    const newDraftRol = {};
    const newDraftSeccion = {};
    usuarios.forEach((u) => {
      newDraftDept[u.id_usuario] =
        u.id_departamento_data?.id ?? u.id_departamento ?? "";
      newDraftRol[u.id_usuario] = u.id_rol_data?.id ?? u.id_rol ?? "";
      newDraftSeccion[u.id_usuario] = u.id_seccion_data?.id ?? u.id_seccion ?? "";
    });
    setDraftDept(newDraftDept);
    setDraftRol(newDraftRol);
    setDraftSeccion(newDraftSeccion);
    setEditMode(true);
    setErr("");
  }

  function cancelEditMode() {
    setEditMode(false);
    setDraftDept({});
    setDraftRol({});
    setDraftSeccion({});
    setSavingBulk(false);
    setErr("");
  }

  async function saveBulkChanges() {
    setSavingBulk(true);
    setErr("");

    try {
      const requests = [];

      usuarios.forEach((u) => {
        const originalDeptId =
          u.id_departamento_data?.id ?? u.id_departamento ?? "";
        const originalRolId = u.id_rol_data?.id ?? u.id_rol ?? "";

        const newDeptId = draftDept[u.id_usuario] ?? "";
        const newRolId = draftRol[u.id_usuario] ?? "";
        const originalSeccionId = u.id_seccion ?? "";
        const newSeccionId = draftSeccion[u.id_usuario] ?? "";
        // solo enviamos PATCH si cambió algo
        if (String(originalDeptId) !== String(newDeptId) ||
            String(originalRolId) !== String(newRolId) ||
            String(originalSeccionId) !== String(newSeccionId)) {
          
              console.log({
                id_departamento: newDeptId,
                id_rol: newRolId,
                id_seccion: newSeccionId,
                  originalDeptId, originalRolId, originalSeccionId }),
              
                  requests.push(          
            api.patch(
              `accounts/usuarios/${u.id_usuario}/update-role-dept/`,
              {
                id_departamento: newDeptId || null,
                id_rol: newRolId || null,
                id_seccion: newSeccionId || null,
              }
            )
          );
        }
      });

      if (requests.length > 0) {
        await Promise.all(requests);
      }

      await loadInitialData();
      setEditMode(false);
      setDraftDept({});
      setDraftRol({});
    } catch (e) {
      console.error(e);
      setErr("No se pudieron guardar los cambios de rol y departamento.");
    } finally {
      setSavingBulk(false);
    }
  }

  if (!IsAdminOrManager) {
    return (
      <div style={{ padding: 24 }}>
        No tenés permisos para ver esta página.
      </div>
    );
  }

  const filtered = usuarios.filter((u) => {
  const text = `
    ${u.documento || ""}
    ${u.nombre || ""}
    ${u.apellido || ""}
    ${u.correo || ""}
    ${u.departamento_nombre || ""}
    ${u.seccion_nombre || ""}
    ${u.rol_nombre || ""}
    ${u.user?.is_active ? "activo" : "inactivo"}
    ${u.is_approved ? "si" : "no"}
  `.toLowerCase();

  return text.includes(search.toLowerCase().trim());
});

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      {/* HEADER + CONTROLES */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 16,
          alignItems: "center",
          marginBottom: 16,
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 24,
              margin: 0,
              fontWeight: 700,
            }}
          >
            Gestión de usuarios
          </h1>
          <p style={{ margin: 0, color: "#6b7280", fontSize: 13 }}>
            Administración de cuentas, roles y departamentos.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            className="auth-input"
            style={{ maxWidth: 260 }}
            placeholder="Buscar"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {!editMode && (
            <button
              type="button"
              onClick={enterEditMode}
              style={{
                border: "none",
                background: "#4f46e5",
                color: "#ffffff",
                cursor: "pointer",
                borderRadius: 999,
                padding: "6px 14px",
                fontSize: 13,
                whiteSpace: "nowrap",
              }}
            >
                                                          Editar roles y departamentos
            </button>
          )}

          {editMode && (
            <>
              <button
                type="button"
                onClick={saveBulkChanges}
                disabled={savingBulk}
                style={{
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  cursor: "pointer",
                  borderRadius: 999,
                  padding: "6px 14px",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                }}
              >
                {savingBulk ? "Guardando..." : "Guardar cambios"}
              </button>
              <button
                type="button"
                onClick={cancelEditMode}
                disabled={savingBulk}
                style={{
                  border: "none",
                  background: "#e5e7eb",
                  color: "#111827",
                  cursor: "pointer",
                  borderRadius: 999,
                  padding: "6px 14px",
                  fontSize: 13,
                  whiteSpace: "nowrap",
                }}
              >
                Cancelar
              </button>
            </>
          )}
        </div>
      </div>

      {loading && <div>Cargando usuarios...</div>}
      {err && <div style={{ color: "#dc2626", marginBottom: 8 }}>{err}</div>}

      {!loading && filtered.length === 0 && (
        <div>No se encontraron usuarios con ese criterio.</div>
      )}

      {!loading && filtered.length > 0 && (
        <div
          style={{
            borderRadius: 12,
            border: "1px solid #e5e7eb",
            overflow: "auto",
            background: "#ffffff",
          }}
        >
          <table style={{ width: "100%",  minWidth: "1600px", borderCollapse: "collapse" }}>
            <thead style={{ background: "#f9fafb" }}>
              <tr>
                  <th style={thStyle}>Estado</th>
                  <th style={thStyle}>Dni</th>
                  <th style={thStyle}>Nombre</th>
                  <th style={thStyle}>Departamento</th>
                  <th style={thStyle}>Sección</th>
                  <th style={thStyle}>Rol</th>
                  
                
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => {
                const fullName = `${u.nombre || ""} ${
                  u.apellido || ""
                }`.trim();
                const deptName = u.departamento_nombre || "-";
                const seccionName = u.seccion_nombre || "-";
                const rolName =  u.rol_nombre || "-";
                const aprobado = u.is_approved ? "Sí" : "No";
                const activo = u.user?.is_active ? "Activo" : "Inactivo";

                const deptValue = draftDept[u.id_usuario] ?? "";
                const rolValue = draftRol[u.id_usuario] ?? "";
                const seccionValue = draftSeccion[u.id_usuario] ?? "";
                return (
                  <tr
                    key={u.id_usuario}
                    style={{ borderTop: "1px solid #e5e7eb" }}
                  >
                  <td style={tdStyle}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <span
                          style={{
                            color: u.user?.is_active ? "#16a34a" : "#dc2626",
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                          }}
                        >
                          {u.user?.is_active ? "▲ Activo" : "▼ Inactivo"}
                        </span>                        {!u.is_approved && (
                          <button
                            type="button"
                            onClick={() => handleApprove(u)}
                            disabled={busyId === u.id_usuario}
                            style={btnSecondary}
                          >
                            {busyId === u.id_usuario
                              ? "Aprobando..."
                              : "Aprobar"}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          disabled={busyId === u.id_usuario}
                          style={btnPrimary}
                        >
                          {busyId === u.id_usuario
                            ? "Actualizando..."
                            : u.user?.is_active
                            ? "Desactivar"
                            : "Reactivar"}
                        </button>
                      </div></td>
                    <td style={tdStyle}>{u.documento || "-"}</td>

                    
                    <td style={tdStyle}>
                      {fullName || u.fullName || "-"}
                    </td>
                       {/* DEPARTAMENTO */}         
                    <td style={tdStyle}>
                  {editMode ? (

                        <select

                          value={deptValue}

                          onChange={(e) =>

                            setDraftDept((prev) => ({

                              ...prev,

                              [u.id_usuario]: e.target.value,

                            }))

                          }

                          style={{

                            padding: "4px 8px",

                            borderRadius: 8,

                            border: "1px solid #d1d5db",

                            fontSize: 13,

                          }}

                        >

                          <option value="">Sin departamento</option>

                          {departamentos.map((d) => (

                          <option

                              key={d.id_departamento}

                              value={d.id_departamento}

                          >

                                {d.nombre_area}

                          </option>

                            ))}

                        </select>

                      ) : (

                        deptName

                      )}
                </td>    
                    {/* SECCIÓN */}
                    <td style={tdStyle}>
                      {editMode ? (

                    <select

                      value={seccionValue}

                      onChange={(e) =>

                        setDraftSeccion((prev) => ({

                          ...prev,

                          [u.id_usuario]: e.target.value,

                        }))

                      }

                    >

                      <option value="">

                        Sin sección

                      </option>



                      {secciones

                        .filter(

                          (s) =>

                            String(s.departamento) ===

                            String(deptValue)

                        )

                        .map((s) => (

                          <option

                            key={s.id}

                            value={s.id}

                          >

                            {s.nombre}

                          </option>

                        ))}

                    </select>

                  ) : (

                    seccionName

                  )}
                    </td>

                   {/* ROL */}
                  
                  <td style={tdStyle}>{editMode ? (

                        <select

                          value={rolValue}

                          onChange={(e) =>

                            setDraftRol((prev) => ({

                              ...prev,

                              [u.id_usuario]: e.target.value,

                            }))

                          }

                          style={{

                            padding: "4px 8px",

                            borderRadius: 8,

                            border: "1px solid #d1d5db",

                            fontSize: 13,

                          }}

                        >

                          <option value="">Sin rol</option>

                          {roles.map((r) => (

                          <option

                               key={r.id_rol}

                               value={r.id_rol}

                               >

                              {r.nombre_rol}

                             </option>

                          ))}

                        </select>

                      ) : (

                        rolName

                      )}</td>
                    
                    <td style={tdStyle}>
                      
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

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
  fontSize: 12,
  color: "#111827",
};

const btnPrimary = {
  border: "none",
  background: "#4f46e5",
  color: "#ffffff",
  cursor: "pointer",
  borderRadius: 999,
  padding: "4px 12px",
  fontSize: 12,
};

const btnSecondary = {
  border: "none",
  background: "#e5e7eb",
  color: "#111827",
  cursor: "pointer",
  borderRadius: 999,
  padding: "4px 12px",
  fontSize: 12,
};
