"use client";

import React, { useState } from "react";
import {
  useAuthUser, CompanyProvider, useCompany,
  NotifyProvider, Spinner, Btn, Badge, ROLES, authLogout,
} from "./shared";
import Login from "./Login";
import Onboarding from "./Onboarding";
import Layout from "./Layout";

// ============================================================
// ETI Multiempresa — App.jsx (Fase F0)
// Estructura ultra-delgada: en cada fase agregamos módulos al switch.
// ============================================================

export default function App() {
  return (
    <NotifyProvider>
      <AppGate />
    </NotifyProvider>
  );
}

// Gate: maneja auth → onboarding → app
function AppGate() {
  const { user, loading } = useAuthUser();

  if (loading) return <FullSplash />;
  if (!user)   return <Login />;

  return (
    <CompanyProvider user={user}>
      <CompanyGate user={user} />
    </CompanyProvider>
  );
}

function CompanyGate({ user }) {
  const { companies, activeCid, loading, company, member } = useCompany();

  if (loading) return <FullSplash />;
  if (!companies || companies.length === 0) return <Onboarding user={user} />;
  if (!activeCid || !company) return <FullSplash msg="Cargando empresa..." />;

  // Si el membership aún no se hidrata, esperar
  if (!member) return <FullSplash msg="Verificando permisos..." />;
  if (!member.isActive) return <Suspended />;

  return <Shell user={user} />;
}

function Shell({ user }) {
  const [active, setActive] = useState("home");

  return (
    <Layout active={active} setActive={setActive}>
      {active === "home" && <Home />}
      {/* Aquí se enchufan los módulos de F1 en adelante:
          {active === "products" && <Products />}
          {active === "pos" && <POS />}
          ... */}
    </Layout>
  );
}

// ============================================================
// Home — dashboard inicial
// ============================================================
function Home() {
  const { company, member, companies } = useCompany();
  const role = ROLES[member?.role];

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div style={{
        background: "linear-gradient(135deg, #1853e6 0%, #0c2a6e 100%)",
        color: "white", padding: "1.75rem", borderRadius: 16, marginBottom: 20,
      }}>
        <div style={{ fontSize: 12, opacity: 0.8, textTransform: "uppercase", letterSpacing: 1 }}>
          Bienvenido a
        </div>
        <h1 style={{ margin: "4px 0 8px", fontSize: 28 }}>
          {company?.name || "ETI Multiempresa"}
        </h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", fontSize: 13 }}>
          <Badge color="white" bg="rgba(255,255,255,0.18)">Sector: {company?.sector || "—"}</Badge>
          <Badge color="white" bg="rgba(255,255,255,0.18)">{company?.currency || "COP"}</Badge>
          {role && <Badge color="white" bg="rgba(255,255,255,0.18)">{role.icon} {role.label}</Badge>}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
        <Tile icon="🏪" title="Empresa configurada" subtitle="Sucursal y bodega principal creadas" />
        <Tile icon="🔐" title="Seguridad multi-tenant" subtitle="Aislamiento por reglas Firestore" />
        <Tile icon="🔌" title="API REST lista" subtitle="/api/v1/health activo · más endpoints en F1" />
        <Tile icon="📦" title="Próxima fase" subtitle="F1: Productos, Clientes, Inventario, Usuarios" />
      </div>

      <div style={{ marginTop: 24, background: "white", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Próximos pasos</h2>
        <ol style={{ marginTop: 12, paddingLeft: 20, color: "#334155", lineHeight: 1.8, fontSize: 14 }}>
          <li>Conecta el proyecto a Firebase Studio (ver <code>docs/DEPLOY.md</code>).</li>
          <li>Configura las variables <code>NEXT_PUBLIC_FIREBASE_*</code> con tu proyecto.</li>
          <li>Despliega reglas: <code>npm run deploy:rules</code></li>
          <li>Avísame cuando quieras arrancar la <strong>Fase F1</strong>: Productos, Clientes, Inventario y Usuarios.</li>
        </ol>
      </div>

      {companies && companies.length > 1 && (
        <div style={{ marginTop: 16, fontSize: 12, color: "#64748b" }}>
          Tienes acceso a {companies.length} empresas. Usa el selector arriba a la izquierda para cambiar.
        </div>
      )}
    </div>
  );
}

function Tile({ icon, title, subtitle }) {
  return (
    <div style={{ background: "white", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0" }}>
      <div style={{ fontSize: 28 }}>{icon}</div>
      <div style={{ marginTop: 6, fontWeight: 700, fontSize: 15 }}>{title}</div>
      <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{subtitle}</div>
    </div>
  );
}

// ============================================================
// Pantallas auxiliares
// ============================================================
function FullSplash({ msg = "Cargando…" }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12, background: "#f8fafc" }}>
      <Spinner size={36} />
      <div style={{ color: "#64748b", fontSize: 14 }}>{msg}</div>
    </div>
  );
}

function Suspended() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "white", padding: 24, borderRadius: 12, textAlign: "center", maxWidth: 400 }}>
        <div style={{ fontSize: 40 }}>🚫</div>
        <h2 style={{ marginTop: 12 }}>Acceso suspendido</h2>
        <p style={{ color: "#64748b" }}>Tu cuenta fue desactivada en esta empresa. Contacta al administrador.</p>
        <Btn variant="secondary" onClick={() => authLogout()} style={{ marginTop: 12 }}>
          Cerrar sesión
        </Btn>
      </div>
    </div>
  );
}
