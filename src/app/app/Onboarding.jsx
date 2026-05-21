"use client";

import React, { useState } from "react";
import { doc, setDoc, serverTimestamp, getDoc, updateDoc, arrayUnion } from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import { Btn, useNotify, genId, sanitizeString } from "./shared";

// Sectores predefinidos (el usuario puede agregar el suyo)
const SECTORS = [
  { id: "retail", label: "Retail / Tienda general" },
  { id: "supermercado", label: "Supermercado / Minimarket" },
  { id: "farmacia", label: "Farmacia / Droguería" },
  { id: "ferreteria", label: "Ferretería / Repuestos" },
  { id: "restaurante", label: "Restaurante / Cafetería" },
  { id: "panaderia", label: "Panadería" },
  { id: "ropa", label: "Ropa / Calzado" },
  { id: "papeleria", label: "Papelería / Útiles" },
  { id: "electronica", label: "Electrónica" },
  { id: "veterinaria", label: "Veterinaria / Mascotas" },
  { id: "licorera", label: "Licorera" },
  { id: "otro", label: "Otro" },
];

export default function Onboarding({ user }) {
  const [view, setView] = useState("home"); // home | create | join
  const notify = useNotify();

  if (view === "create") return <CreateCompany user={user} onCancel={() => setView("home")} notify={notify} />;
  if (view === "join")   return <JoinCompany user={user} onCancel={() => setView("home")} notify={notify} />;

  return (
    <div style={wrap}>
      <Card>
        <h1 style={{ margin: 0, fontSize: 24, color: "#0f172a" }}>Bienvenido a ETI Multiempresa</h1>
        <p style={{ color: "#64748b", marginTop: 8 }}>
          Para empezar, crea tu empresa o únete a una existente con un código de invitación.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 24 }}>
          <button onClick={() => setView("create")} style={tile}>
            <div style={{ fontSize: 32 }}>🏢</div>
            <div style={{ fontWeight: 700, marginTop: 6 }}>Crear empresa</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>Eres el propietario</div>
          </button>
          <button onClick={() => setView("join")} style={tile}>
            <div style={{ fontSize: 32 }}>🎟️</div>
            <div style={{ fontWeight: 700, marginTop: 6 }}>Tengo código</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>Unirme a una empresa</div>
          </button>
        </div>
      </Card>
    </div>
  );
}

function CreateCompany({ user, onCancel, notify }) {
  const [name, setName] = useState("");
  const [sector, setSector] = useState("retail");
  const [legal, setLegal] = useState(""); // NIT/RUT
  const [country, setCountry] = useState("CO");
  const [busy, setBusy] = useState(false);

  async function onCreate(e) {
    e.preventDefault();
    if (!name.trim()) return notify.error("Escribe el nombre de la empresa");
    setBusy(true);
    try {
      const db = getFirebaseDb();
      const cid = `c_${genId()}`;
      const companyData = {
        name: sanitizeString(name, 200),
        sector,
        legalId: sanitizeString(legal, 50),
        country,
        currency: country === "CO" ? "COP" : "USD",
        ownerUid: user.uid,
        ownerEmail: user.email || "",
        isActive: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      // 1. Crear empresa
      await setDoc(doc(db, "companies", cid), companyData);
      // 2. Auto-añadirse como owner
      await setDoc(doc(db, "companies", cid, "members", user.uid), {
        role: "owner",
        isActive: true,
        email: user.email || "",
        displayName: user.displayName || user.email || "",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // 3. Crear sucursal y bodega principal por defecto
      await setDoc(doc(db, "companies", cid, "branches", "main"), {
        name: "Principal",
        isActive: true,
        isMain: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "companies", cid, "warehouses", "main"), {
        name: "Bodega principal",
        branchId: "main",
        isActive: true,
        isMain: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // 4. Agregar a /users/{uid}.companyIds
      await updateDoc(doc(db, "users", user.uid), {
        companyIds: arrayUnion(cid),
        updatedAt: serverTimestamp(),
      });
      // 5. Marcar como activa
      if (typeof window !== "undefined") localStorage.setItem("eti_active_cid", cid);
      notify.success(`¡Empresa "${name}" creada!`);
      // El CompanyProvider detectará el cambio y la app navegará sola
    } catch (e) {
      console.error(e);
      notify.error(e.message || "No se pudo crear la empresa");
    } finally { setBusy(false); }
  }

  return (
    <div style={wrap}>
      <Card>
        <h1 style={{ margin: 0, fontSize: 22 }}>Crear empresa</h1>
        <form onSubmit={onCreate} style={{ marginTop: 16 }}>
          <Field label="Nombre de la empresa *">
            <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={200} style={inp} />
          </Field>
          <Field label="Sector">
            <select value={sector} onChange={(e) => setSector(e.target.value)} style={inp}>
              {SECTORS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </Field>
          <Field label="NIT / RUT / Identificación legal (opcional)">
            <input value={legal} onChange={(e) => setLegal(e.target.value)} maxLength={50} style={inp} />
          </Field>
          <Field label="País">
            <select value={country} onChange={(e) => setCountry(e.target.value)} style={inp}>
              <option value="CO">Colombia (COP)</option>
              <option value="MX">México (MXN)</option>
              <option value="PE">Perú (PEN)</option>
              <option value="EC">Ecuador (USD)</option>
              <option value="US">Estados Unidos (USD)</option>
            </select>
          </Field>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Btn variant="secondary" onClick={onCancel} type="button">Cancelar</Btn>
            <Btn type="submit" disabled={busy} style={{ flex: 1 }}>{busy ? "Creando..." : "Crear empresa"}</Btn>
          </div>
        </form>
      </Card>
    </div>
  );
}

function JoinCompany({ user, onCancel, notify }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function onJoin(e) {
    e.preventDefault();
    notify.info("Función de unirse por código se habilita en F1 (con Cloud Function de invitaciones).");
    // En F1: leer /invites/{code}, validar, crear member y agregar a users/{uid}.companyIds
  }

  return (
    <div style={wrap}>
      <Card>
        <h1 style={{ margin: 0, fontSize: 22 }}>Unirme con código</h1>
        <p style={{ color: "#64748b", marginTop: 8 }}>El administrador de la empresa te dará un código de 8 caracteres.</p>
        <form onSubmit={onJoin} style={{ marginTop: 16 }}>
          <Field label="Código de invitación">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={12} style={{ ...inp, letterSpacing: 2, fontFamily: "monospace", textAlign: "center", fontSize: 18 }} />
          </Field>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Btn variant="secondary" onClick={onCancel} type="button">Cancelar</Btn>
            <Btn type="submit" disabled={busy} style={{ flex: 1 }}>{busy ? "..." : "Unirme"}</Btn>
          </div>
        </form>
      </Card>
    </div>
  );
}

// ---- estilos ----
const wrap = { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f8fafc", padding: 16 };
const tile = { padding: 20, background: "#f8fafc", border: "2px solid #e2e8f0", borderRadius: 12, cursor: "pointer", textAlign: "center" };
const inp = { width: "100%", padding: "0.6rem 0.75rem", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 14 };

function Card({ children }) {
  return (
    <div style={{ background: "white", borderRadius: 16, padding: 28, maxWidth: 480, width: "100%", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>
      {children}
    </div>
  );
}
function Field({ label, children }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>{label}</span>
      {children}
    </label>
  );
}
