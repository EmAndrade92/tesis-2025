import { createContext, useContext, useEffect, useState } from "react";
import { loginApi } from "../api/auth.api";

// Helper para decodificar el JWT
function decodeToken(token) {
  try {
    const payloadBase64 = token.split(".")[1];
    const jsonPayload = atob(payloadBase64);
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error("❌ Error decodificando token:", e);
    return null;
  }
}

const AuthContext = createContext(null);

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // 🚀 Al iniciar la app
  useEffect(() => {
    console.log("🔐 AuthContext iniciando...");

    const access = localStorage.getItem("access");
    console.log("📦 Token encontrado:", access);

    if (access) {
      const payload = decodeToken(access);
      console.log("📨 Payload:", payload);

      if (payload) {
        setUser({
          username: payload.username,
          rol: payload.rol,
          isApproved: payload.is_approved,
          idUsuario: payload.id_usuario,
          isStaff: payload.is_staff,
          isSuperuser: payload.is_superuser,
        });
      }
    }

    setReady(true);
    console.log("✅ Auth listo");
  }, []);

  // 🔑 Login
  const login = async (username, password) => {
    console.log("🔑 Intentando login...");

    const data = await loginApi({ username, password });

    console.log("✅ Tokens recibidos:", data);

    localStorage.setItem("access", data.access);
    localStorage.setItem("refresh", data.refresh);

    const payload = decodeToken(data.access);

    const newUser = payload
      ? {
          username: payload.username,
          rol: payload.rol,
          isApproved: payload.is_approved,
          idUsuario: payload.id_usuario,
          isStaff: payload.is_staff,
          isSuperuser: payload.is_superuser,
        }
      : null;

    setUser(newUser);

    return newUser;
  };

  // 🚪 Logout
  const signOut = () => {
    console.log("🚪 Cerrando sesión");

    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    setUser(null);
  };

  const value = {
    user,
    authed: !!user,
    ready,
    login,
    signOut,
  };

  // ⚠️ CLAVE: evitar pantalla en blanco
  if (!ready) {
    return <h1 style={{ padding: "20px" }}>Cargando aplicación...</h1>;
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}