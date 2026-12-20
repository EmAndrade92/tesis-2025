// client/src/pages/PendienteAprobacionPage.jsx
import { useAuth } from "../context/AuthContext";

export default function PendienteAprobacionPage() {
  const { signOut, user } = useAuth();

  return (
    <div
      style={{
        maxWidth: 480,
        margin: "4rem auto",
        padding: 24,
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 12,
        color: "#111827",
        textAlign: "center",
      }}
    >
      <h2 style={{ margin: "0 0 12px", color: "#111827" }}>
        Tu cuenta está pendiente de aprobación
      </h2>
      <p style={{ color: "#4b5563", lineHeight: 1.5 }}>
        Hola{user?.username ? `, ${user.username}` : ""}. Un administrador tiene que
        aprobar tu registro antes de que puedas usar la aplicación.
      </p>
      <p style={{ color: "#4b5563", lineHeight: 1.5 }}>
        Cuando te aprueben, volvé a iniciar sesión.
      </p>
      <button
        type="button"
        onClick={signOut}
        style={{
          marginTop: 16,
          padding: "8px 16px",
          borderRadius: 8,
          border: "1px solid #d1d5db",
          background: "#ffffff",
          color: "#111827",
          cursor: "pointer",
        }}
      >
        Cerrar sesión
      </button>
    </div>
  );
}