import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PendienteAprobacionPage from "../pages/PendienteAprobacionPage";

export default function ProtectedRoute({ children }) {
  const { authed, ready, user } = useAuth();

  // Mientras el AuthContext está chequeando el token
  if (!ready) {
    return null;
  }

  // Sin sesión → login
  if (!authed) {
    return <Navigate to="/login" replace />;
  }

  // Con sesión pero sin aprobar → pantalla de pendiente.
  // El superusuario no tiene perfil de negocio, así que queda excluido.
  if (!user.isSuperuser && user.isApproved !== true) {
    return <PendienteAprobacionPage />;
  }

  return children;
}