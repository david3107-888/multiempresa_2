"use client";

import React, { useState } from "react";
import {
  authLoginEmail, authRegisterEmail, authLoginGoogle, authResetPassword,
  Btn, Spinner,
} from "./shared";

export default function Login() {
  const [mode, setMode] = useState("login"); // login | register | reset
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setErr(""); setInfo(""); setBusy(true);
    try {
      if (mode === "login") {
        await authLoginEmail(email, pass);
      } else if (mode === "register") {
        if (pass.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres");
        await authRegisterEmail(email, pass, name);
      } else if (mode === "reset") {
        await authResetPassword(email);
        setInfo("Te enviamos un correo para restablecer la contraseña.");
      }
    } catch (e) {
      setErr(humanError(e));
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    setErr(""); setBusy(true);
    try { await authLoginGoogle(); }
    catch (e) { setErr(humanError(e)); }
    finally { setBusy(false); }
  }

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "linear-gradient(135deg, #1853e6 0%, #0c2a6e 100%)", padding: 16,
    }}>
      <div style={{
        background: "white", borderRadius: 16, padding: "2rem", width: "100%", maxWidth: 420,
        boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
      }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 32, fontWeight: 800, color: "#1853e6", letterSpacing: -1 }}>ETI</div>
          <div style={{ color: "#64748b", fontSize: 13, marginTop: 4 }}>Multiempresa · POS</div>
        </div>

        <form onSubmit={onSubmit}>
          {mode === "register" && (
            <Field label="Nombre completo">
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={inputStyle} />
            </Field>
          )}
          <Field label="Correo electrónico">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" style={inputStyle} />
          </Field>
          {mode !== "reset" && (
            <Field label="Contraseña">
              <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} required autoComplete={mode === "register" ? "new-password" : "current-password"} style={inputStyle} />
            </Field>
          )}

          {err && <div style={errStyle}>{err}</div>}
          {info && <div style={infoStyle}>{info}</div>}

          <Btn type="submit" disabled={busy} style={{ width: "100%", marginTop: 8 }}>
            {busy ? "..." : mode === "login" ? "Ingresar" : mode === "register" ? "Crear cuenta" : "Enviar correo"}
          </Btn>
        </form>

        <div style={{ display: "flex", alignItems: "center", margin: "1.25rem 0", gap: 8 }}>
          <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
          <span style={{ color: "#94a3b8", fontSize: 12 }}>o</span>
          <div style={{ flex: 1, height: 1, background: "#e2e8f0" }} />
        </div>

        <Btn variant="secondary" onClick={onGoogle} disabled={busy} style={{ width: "100%" }}>
          Continuar con Google
        </Btn>

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 13, color: "#64748b" }}>
          {mode === "login" && (
            <>
              ¿No tienes cuenta?{" "}
              <button type="button" onClick={() => setMode("register")} style={linkStyle}>Regístrate</button>
              {" · "}
              <button type="button" onClick={() => setMode("reset")} style={linkStyle}>Olvidé mi contraseña</button>
            </>
          )}
          {mode === "register" && (
            <>¿Ya tienes cuenta? <button type="button" onClick={() => setMode("login")} style={linkStyle}>Ingresa</button></>
          )}
          {mode === "reset" && (
            <button type="button" onClick={() => setMode("login")} style={linkStyle}>Volver al ingreso</button>
          )}
        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "0.6rem 0.75rem", border: "1px solid #cbd5e1",
  borderRadius: 8, fontSize: 14, outline: "none",
};
const errStyle = { color: "#dc2626", background: "#fee2e2", padding: "0.6rem 0.75rem", borderRadius: 8, fontSize: 13, marginTop: 8 };
const infoStyle = { color: "#065f46", background: "#d1fae5", padding: "0.6rem 0.75rem", borderRadius: 8, fontSize: 13, marginTop: 8 };
const linkStyle = { background: "transparent", border: 0, color: "#1853e6", cursor: "pointer", fontWeight: 600, padding: 0 };

function Field({ label, children }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>{label}</span>
      {children}
    </label>
  );
}

function humanError(e) {
  const code = e?.code || "";
  const map = {
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/user-not-found": "Esa cuenta no existe.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/email-already-in-use": "Ese correo ya está registrado.",
    "auth/weak-password": "Contraseña demasiado débil (mínimo 6 caracteres).",
    "auth/network-request-failed": "Sin conexión. Revisa tu internet.",
    "auth/too-many-requests": "Demasiados intentos. Espera unos minutos.",
    "auth/invalid-email": "Correo inválido.",
  };
  return map[code] || e?.message || "Ocurrió un error";
}
