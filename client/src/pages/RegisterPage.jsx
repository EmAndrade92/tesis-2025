import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";

export default function RegisterPage() {
  const nav = useNavigate();

  const [form, setForm] = useState({
    username: "",
    password: "",
    nombre: "",
    apellido: "",
    correo: "",
    documento: "",
  });

  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function onSubmit(e) {
    e.preventDefault();

    setErr("");
    setSuccess("");

    // Validaciones básicas
    if (
      !form.username ||
      !form.password ||
      !form.nombre ||
      !form.apellido ||
      !form.correo ||
      !form.documento
    ) {
      setErr("Todos los campos son obligatorios.");
      return;
    }

    const payload = {
      username: form.username,
      password: form.password,
      nombre: form.nombre,
      apellido: form.apellido,
      correo: form.correo,
      documento: form.documento,
    };

    try {
      await api.post("/auth/register/", payload);

      setSuccess(
        "Tu cuenta fue creada correctamente y quedó pendiente de aprobación."
      );

      setTimeout(() => {
        nav("/login");
      }, 2500);

    } catch (e) {
      console.error(e);

      const data = e?.response?.data;

      if (data) {
        const msgs = Object.values(data).flat().join(" ");
        setErr(msgs || "No se pudo registrar el usuario.");
      } else {
        setErr("No se pudo registrar el usuario.");
      }
    }
  }

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={onSubmit}>
        <h1>Crear cuenta</h1>

        <p
          style={{
            marginBottom: "1.5rem",
            color: "#6b7280",
            fontSize: "0.95rem",
          }}
        >
          Tu cuenta deberá ser aprobada por un administrador antes de poder
          acceder al sistema.
        </p>

        <div className="auth-field">
          <label>Usuario</label>

          <input
            className="auth-input"
            name="username"
            value={form.username}
            onChange={handleChange}
          />
        </div>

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

        <div className="auth-field">
          <label>Nombre</label>

          <input
            className="auth-input"
            name="nombre"
            value={form.nombre}
            onChange={handleChange}
          />
        </div>

        <div className="auth-field">
          <label>Apellido</label>

          <input
            className="auth-input"
            name="apellido"
            value={form.apellido}
            onChange={handleChange}
          />
        </div>

        <div className="auth-field">
          <label>Correo electrónico</label>

          <input
            className="auth-input"
            type="email"
            name="correo"
            value={form.correo}
            onChange={handleChange}
          />
        </div>

        <div className="auth-field">
          <label>DNI / Documento</label>

          <input
            className="auth-input"
            name="documento"
            value={form.documento}
            onChange={handleChange}
          />
        </div>

        {err && <div className="auth-error">{err}</div>}

        {success && <div className="auth-success">{success}</div>}

        <button className="auth-btn" type="submit">
          Registrarme
        </button>

        <div className="auth-footer">
          ¿Ya tenés cuenta?{" "}
          <Link to="/login" className="auth-link">
            Volvé al login
          </Link>
        </div>
      </form>
    </div>
  );
}