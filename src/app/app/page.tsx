"use client";

import dynamic from "next/dynamic";

const App = dynamic(() => import("./App"), {
  ssr: false,
  loading: () => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", flexDirection: "column", gap: 12 }}>
      <div className="eti-pulse" style={{ fontSize: 28, fontWeight: 700, color: "#1853e6" }}>ETI</div>
      <div style={{ color: "#64748b", fontSize: 14 }}>Cargando…</div>
    </div>
  ),
});

export default function AppPage() {
  return <App />;
}
