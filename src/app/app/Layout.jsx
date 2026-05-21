"use client";

import React, { useState } from "react";
import { useCompany, useAuthUser, authLogout, MODS, ROLES, can, Badge, useIsMobile } from "./shared";
import SelectorEmpresa from "./SelectorEmpresa";

export default function Layout({ active, setActive, children }) {
  const { user } = useAuthUser();
  const { company, member, companies } = useCompany();
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(!isMobile);

  const role = ROLES[member?.role] || null;
  const visibleMods = MODS.filter((m) => !m.roles || m.roles.includes(member?.role));

  return (
    <div style={{ minHeight: "100vh", display: "flex", background: "#f8fafc" }}>
      {/* Sidebar */}
      {sidebarOpen && (
        <aside style={{
          width: isMobile ? "100%" : 240,
          position: isMobile ? "fixed" : "static",
          inset: isMobile ? 0 : "auto",
          zIndex: isMobile ? 100 : 1,
          background: "white", borderRight: "1px solid #e2e8f0",
          display: "flex", flexDirection: "column",
        }}>
          <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 18, color: "#1853e6", letterSpacing: -0.5 }}>ETI</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Multiempresa</div>
            </div>
            {isMobile && (
              <button onClick={() => setSidebarOpen(false)} style={iconBtn}>✕</button>
            )}
          </div>

          {/* Empresa activa */}
          <div style={{ padding: "0.75rem 1rem", borderBottom: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>Empresa</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>{company?.name || "—"}</div>
            {role && (
              <div style={{ marginTop: 6 }}>
                <Badge color={role.color} bg={role.color + "20"}>{role.icon} {role.label}</Badge>
              </div>
            )}
            {companies && companies.length > 1 && (
              <div style={{ marginTop: 8 }}>
                <SelectorEmpresa />
              </div>
            )}
          </div>

          {/* Módulos */}
          <nav style={{ flex: 1, padding: "0.5rem", overflow: "auto" }}>
            {visibleMods.map((m) => (
              <button
                key={m.id}
                onClick={() => { setActive(m.id); if (isMobile) setSidebarOpen(false); }}
                style={{
                  display: "flex", alignItems: "center", gap: 10, width: "100%",
                  padding: "0.6rem 0.75rem", marginBottom: 2,
                  background: active === m.id ? "#eef2ff" : "transparent",
                  color: active === m.id ? "#1853e6" : "#334155",
                  border: 0, borderRadius: 8, cursor: "pointer",
                  fontSize: 14, fontWeight: active === m.id ? 700 : 500, textAlign: "left",
                }}
              >
                <span style={{ fontSize: 18 }}>{m.icon}</span>
                <span>{m.label}</span>
              </button>
            ))}
            <div style={{ marginTop: 16, padding: "0.5rem 0.75rem", color: "#94a3b8", fontSize: 11 }}>
              Más módulos se activan en las próximas fases.
            </div>
          </nav>

          {/* Usuario */}
          <div style={{ borderTop: "1px solid #e2e8f0", padding: "0.75rem 1rem" }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{user?.displayName || user?.email}</div>
            <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>{user?.email}</div>
            <button onClick={() => authLogout()} style={{
              background: "transparent", border: "1px solid #cbd5e1",
              padding: "0.4rem 0.75rem", borderRadius: 8, cursor: "pointer",
              fontSize: 12, fontWeight: 600, width: "100%",
            }}>Cerrar sesión</button>
          </div>
        </aside>
      )}

      {/* Main */}
      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <header style={{
          height: 56, borderBottom: "1px solid #e2e8f0", background: "white",
          display: "flex", alignItems: "center", padding: "0 1rem", gap: 12,
        }}>
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)} style={iconBtn} aria-label="Abrir menú">☰</button>
          )}
          <div style={{ fontSize: 14, fontWeight: 600 }}>
            {MODS.find((m) => m.id === active)?.label || "ETI Multiempresa"}
          </div>
          <div style={{ marginLeft: "auto", fontSize: 12, color: "#64748b" }}>
            Fase F0 · Base multi-tenant
          </div>
        </header>

        <div style={{ flex: 1, padding: "1.25rem", overflow: "auto" }}>
          {children}
        </div>
      </main>
    </div>
  );
}

const iconBtn = {
  background: "transparent", border: "1px solid #cbd5e1",
  padding: "0.35rem 0.6rem", borderRadius: 8, cursor: "pointer",
  fontSize: 16, fontWeight: 700,
};
