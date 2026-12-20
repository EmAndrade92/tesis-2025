// client/src/pages/AdminCreateUserPage.jsx

import { useState, useEffect } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  username: "",
  password: "",
  nombre: "",
  apellido: "",
  correo: "",
  documento: "",
  id_departamento: "",
  id_seccion: "",
  id_rol: "",
};

export default function AdminCreateUserPage() {
  const { user } = useAuth();

  const [form, setForm] = useState(initialForm);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);

  // LISTAS
  const [roles, setRoles] = useState([]);
  const [departamentos, setDepartamentos] = useState([]);
  const [secciones, setSecciones] = useState([]);

  // ---------------------------------------------------
  // PERMISOS
  // ---------------------------------------------------

   const IsAdminOrManager =
    (user?.rol || "").toLowerCase().startsWith("admin") ||
    user?.isSuperuser === true ||
    user?.is_superuser === true;

  // ---------------------------------------------------
  // CARGA INICIAL
  // ---------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      setDataLoading(true);

      try {
        const [rolesRes, deptosRes] = await Promise.all([
          api.get("accounts/roles/"),
          api.get("accounts/departamentos/"),
        ]);

        if (cancelled) return;

        setRoles(rolesRes.data);
        setDepartamentos(deptosRes.data);

      } catch (error) {
        console.error("Error cargando opciones:", error);

      } finally {
        if (!cancelled) {
          setDataLoading(false);
        }
      }
    }

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  // ---------------------------------------------------
  // CARGAR SECCIONES SEGÚN DEPARTAMENTO
  // ---------------------------------------------------

  const fetchSecciones = async (departamentoId) => {

    if (!departamentoId) {
      setSecciones([]);
      return;
    }

    try {

      const response = await api.get(
        `accounts/secciones/?departamento=${departamentoId}`
      );

      setSecciones(response.data);

    } catch (error) {

      console.error("Error cargando secciones:", error);

    }
  };

  // ---------------------------------------------------
  // HANDLE CHANGE
  // ---------------------------------------------------

  const handleChange = async (e) => {

    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Cuando cambia el departamento
    if (name === "id_departamento") {

      // limpiar sección seleccionada
      setForm((prev) => ({
        ...prev,
        id_departamento: value,
        id_seccion: "",
      }));

      await fetchSecciones(value);
    }
  };

  // ---------------------------------------------------
  // SUBMIT
  // ---------------------------------------------------

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");
    setSuccess("");

    if (
  !form.username ||
  !form.password ||
  !form.nombre ||
  !form.apellido ||
  !form.correo ||
  !form.documento
){
      setError(
        "Usuario, contraseña, nombre, apellido, correo y documento son obligatorios."
      );
      return;
    }

    const payload = {
      username: form.username,
      password: form.password,
      nombre: form.nombre,
      apellido: form.apellido,
      correo: form.correo,
      documento: form.documento || "",

      id_departamento: form.id_departamento || null,
      id_seccion: form.id_seccion || null,
      id_rol: form.id_rol || null,
      };

    setLoading(true);

    try {

      await api.post("auth/admin-register/", payload);

      setSuccess("Usuario creado correctamente ✅");

      setForm(initialForm);

      setSecciones([]);

    } catch (e) {

      console.error(e);

      const data = e?.response?.data;

      let detail = "No se pudo crear el usuario.";

      if (data) {
        detail =
          data.username?.[0] ||
          data.correo?.[0] ||
          data.detail ||
          JSON.stringify(data);
      }

      setError(detail);

    } finally {

      setLoading(false);

    }
  };

  // ---------------------------------------------------
  // LOADING
  // ---------------------------------------------------

  if (loading || dataLoading) {
    return (
      <div
        style={{
          maxWidth: 640,
          margin: "2rem auto",
          padding: "0 1rem",
        }}
      >
        Cargando datos y opciones...
      </div>
    );
  }

  // ---------------------------------------------------
  // SIN PERMISOS
  // ---------------------------------------------------

  if (!IsAdminOrManager) {
    return (
      <div style={{ padding: 24 }}>
        No tenés permisos para crear usuarios.
      </div>
    );
  }

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------

  return (
    <div
      style={{
        maxWidth: 640,
        margin: "2rem auto",
        padding: "0 1rem",
      }}
    >

      <h1 style={{ marginBottom: 8 }}>
        Crear usuario
      </h1>

      <p
        style={{
          marginBottom: 24,
          color: "#4b5563",
        }}
      >
        Desde acá podés cargar manualmente un empleado.
      </p>

      {error && (
        <div
          style={{
            marginBottom: 12,
            color: "#dc2626",
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            marginBottom: 12,
            color: "#16a34a",
          }}
        >
          {success}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="auth-form"
      >

        {/* USUARIO */}

        <div className="auth-field">
          <label>Usuario</label>

          <input
            className="auth-input"
            name="username"
            value={form.username}
            onChange={handleChange}
          />
        </div>

        {/* PASSWORD */}

        <div className="auth-field">
          <label>Contraseña</label>

          <input
            className="auth-input"
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        {/* NOMBRE */}

        <div className="auth-field">
          <label>Nombre</label>

          <input
            className="auth-input"
            name="nombre"
            value={form.nombre}
            onChange={handleChange}
          />
        </div>

        {/* APELLIDO */}

        <div className="auth-field">
          <label>Apellido</label>

          <input
            className="auth-input"
            name="apellido"
            value={form.apellido}
            onChange={handleChange}
          />
        </div>

        {/* CORREO */}

        <div className="auth-field">
          <label>Correo</label>

          <input
            className="auth-input"
            type="email"
            name="correo"
            value={form.correo}
            onChange={handleChange}
          />
        </div>

        {/* DOCUMENTO */}

        <div className="auth-field">
          <label>DNI / Documento</label>

          <input
            className="auth-input"
            name="documento"
            value={form.documento}
            onChange={handleChange}
          />
        </div>

        <hr style={{ margin: "1.5rem 0" }} />

        <h2
          style={{
            fontSize: "1.2rem",
            fontWeight: 600,
            color: "#111827",
            marginBottom: "1rem",
          }}
        >
          Asignación
        </h2>

        {/* DEPARTAMENTO */}

        <div className="auth-field">

          <label>Departamento</label>

          <select
            className="auth-input"
            name="id_departamento"
            value={form.id_departamento}
            onChange={handleChange}
          >

            <option value="">
              Seleccionar Departamento
            </option>

            {departamentos.map((depto) => (

              <option
                key={depto.id_departamento}
                value={depto.id_departamento}
              >
                {depto.nombre_area}
              </option>

            ))}

          </select>

        </div>

        {/* SECCIÓN */}

        <div className="auth-field">

          <label>Sección</label>

          <select
            className="auth-input"
            name="id_seccion"
            value={form.id_seccion}
            onChange={handleChange}
          >

            <option value="">
              Seleccionar sección
            </option>

            {secciones.map((sec) => (

              <option
                key={sec.id}
                value={sec.id}
              >
                {sec.nombre}
              </option>

            ))}

          </select>

        </div>

        {/* ROL */}

        <div className="auth-field">

          <label>Rol</label>

          <select
            className="auth-input"
            name="id_rol"
            value={form.id_rol}
            onChange={handleChange}
          >

            <option value="">
              Seleccionar Rol
            </option>

            {roles.map((rol) => (

              <option
                key={rol.id_rol}
                value={rol.id_rol}
              >
                {rol.nombre_rol}
              </option>

            ))}

          </select>

        </div>

          {/* BOTÓN */}

        <button
          className="auth-btn"
          type="submit"
          disabled={loading}
          style={{ marginTop: 8 }}
        >
          {loading ? "Creando..." : "Crear usuario"}
        </button>

      </form>
    </div>
  );
}