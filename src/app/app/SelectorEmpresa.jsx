"use client";

import React from "react";
import { useCompany, ROLES, Btn, Badge } from "./shared";

export default function SelectorEmpresa() {
  const { companies, activeCid, switchCompany } = useCompany();

  if (!companies || companies.length <= 1) return null;

  const active = companies.find((c) => c.id === activeCid);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <select
        value={activeCid || ""}
        onChange={(e) => switchCompany(e.target.value)}
        style={{
          padding: "0.4rem 0.75rem", border: "1px solid #cbd5e1",
          borderRadius: 8, fontSize: 13, fontWeight: 600, background: "white",
          cursor: "pointer", minWidth: 180,
        }}
        title="Cambiar empresa activa"
      >
        {companies.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    </div>
  );
}
