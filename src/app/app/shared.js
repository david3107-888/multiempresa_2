"use client";

// ============================================================
// ETI Multiempresa — shared.js
// Hub central de helpers, wrappers Firestore y componentes UI.
// Diseño multi-tenant: la mayoría de helpers reciben `cid` (companyId).
// ============================================================

import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from "react";
import {
  collection, doc, onSnapshot, query, where, orderBy, limit, startAfter,
  getDoc, getDocs, setDoc, addDoc, updateDoc, runTransaction, writeBatch,
  serverTimestamp, Timestamp,
} from "firebase/firestore";
import {
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { getFirebaseAuth, getFirebaseDb } from "@/lib/firebase";
import { sanitizeString, sanitizeEmail } from "@/lib/sanitize";

// Re-export para que otros módulos los importen desde './shared'
export { sanitizeString, sanitizeEmail };

// ============================================================
// 1. Constantes
// ============================================================

// Roles dentro de UNA empresa. Coinciden con firestore.rules.
export const ROLES = {
  owner:      { id: "owner",      label: "Propietario",  icon: "👑", color: "#7c3aed" },
  admin:      { id: "admin",      label: "Administrador",icon: "🛡️", color: "#1853e6" },
  supervisor: { id: "supervisor", label: "Supervisor",   icon: "👔", color: "#0891b2" },
  cashier:    { id: "cashier",    label: "Cajero (POS)", icon: "🧾", color: "#059669" },
  seller:     { id: "seller",     label: "Vendedor",     icon: "💼", color: "#ea580c" },
  warehouse:  { id: "warehouse",  label: "Bodeguero",    icon: "🏭", color: "#92400e" },
  accountant: { id: "accountant", label: "Contador",     icon: "🧮", color: "#475569" },
  viewer:     { id: "viewer",     label: "Solo lectura", icon: "👁️", color: "#64748b" },
};

export const ROLE_LIST = Object.values(ROLES);

// Módulos de la app (se llena con cada fase). En F0 sólo home.
export const MODS = [
  { id: "home", label: "Inicio", icon: "🏠", roles: ["owner","admin","supervisor","cashier","seller","warehouse","accountant","viewer"] },
  // F1: products, customers, inventory
  // F2: pos, purchases, cash-session, payments, printing
  // F3: receivables, budgets, profitability, sales-reports
  // F4: dian, loyalty, returns, ai
];

// Unidades de medida base (cada empresa puede añadir las suyas en /companies/{cid}/units)
export const UNITS_INIT = [
  { id: "und", label: "Unidad", short: "und", decimal: false, weighable: false },
  { id: "kg",  label: "Kilogramo", short: "kg", decimal: true, weighable: true },
  { id: "g",   label: "Gramo", short: "g", decimal: false, weighable: true },
  { id: "lb",  label: "Libra", short: "lb", decimal: true, weighable: true },
  { id: "lt",  label: "Litro", short: "L", decimal: true, weighable: false },
  { id: "ml",  label: "Mililitro", short: "ml", decimal: false, weighable: false },
  { id: "m",   label: "Metro", short: "m", decimal: true, weighable: false },
  { id: "caja",label: "Caja", short: "caja", decimal: false, weighable: false },
  { id: "paq", label: "Paquete", short: "paq", decimal: false, weighable: false },
  { id: "doc", label: "Docena", short: "doc", decimal: false, weighable: false },
];

// Medios de pago base (editable por empresa)
export const PAYMENT_METHODS_INIT = [
  { id: "efectivo", label: "Efectivo", icon: "💵", needsRef: false },
  { id: "tarjeta_debito", label: "Tarjeta Débito", icon: "💳", needsRef: true },
  { id: "tarjeta_credito", label: "Tarjeta Crédito", icon: "💳", needsRef: true },
  { id: "transferencia", label: "Transferencia", icon: "🏦", needsRef: true },
  { id: "nequi", label: "Nequi", icon: "📱", needsRef: true },
  { id: "daviplata", label: "Daviplata", icon: "📱", needsRef: true },
  { id: "credito", label: "Crédito Cliente", icon: "📒", needsRef: false },
];

// ============================================================
// 2. Formato
// ============================================================

const _cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0 });
const _qty = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 3 });

export const fmt    = (n) => _cop.format(Number(n) || 0);
export const fmtQty = (n) => _qty.format(Number(n) || 0);
export const fmtDate = (d) => {
  if (!d) return "";
  const date = d?.toDate ? d.toDate() : (d instanceof Date ? d : new Date(d));
  return date.toLocaleDateString("es-CO", { year: "numeric", month: "2-digit", day: "2-digit" });
};
export const fmtDateTime = (d) => {
  if (!d) return "";
  const date = d?.toDate ? d.toDate() : (d instanceof Date ? d : new Date(d));
  return date.toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" });
};

export const now = () => serverTimestamp();
export const genId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// ============================================================
// 3. Wrappers Firestore (multi-tenant: todo requiere cid)
// ============================================================

// Helper interno: construir doc/col bajo /companies/{cid}/...
const tdoc = (cid, ...segs) => doc(getFirebaseDb(), "companies", cid, ...segs);
const tcol = (cid, ...segs) => collection(getFirebaseDb(), "companies", cid, ...segs);

export const fsDb = () => getFirebaseDb();

// Listener simple a una subcolección del tenant. Retorna unsubscribe.
export function fsListen(cid, colName, setter, opts = {}) {
  if (!cid) return () => {};
  let q = tcol(cid, colName);
  if (opts.orderBy) q = query(q, orderBy(opts.orderBy, opts.orderDir || "asc"));
  if (opts.limit)   q = query(q, limit(opts.limit));
  return onSnapshot(q, (snap) => {
    setter(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (err) => console.error(`[fsListen ${colName}]`, err));
}

// Listener con query filters arbitrarios (where, orderBy)
export function fsListenQuery(cid, colName, filters, setter) {
  if (!cid) return () => {};
  const q = query(tcol(cid, colName), ...filters);
  return onSnapshot(q, (snap) => {
    setter(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  }, (err) => console.error(`[fsListenQuery ${colName}]`, err));
}

// Listener a un documento único
export function fsListenDoc(cid, colName, id, setter) {
  if (!cid || !id) return () => {};
  return onSnapshot(tdoc(cid, colName, id), (snap) => {
    setter(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  });
}

export async function fsGet(cid, colName, id) {
  const snap = await getDoc(tdoc(cid, colName, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function fsGetAll(cid, colName, filters = []) {
  const q = filters.length ? query(tcol(cid, colName), ...filters) : tcol(cid, colName);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Crea o actualiza un documento. Agrega audit fields automáticamente.
export async function fsSet(cid, colName, id, data, user) {
  const ref = id ? tdoc(cid, colName, id) : doc(tcol(cid, colName));
  const audit = {
    updatedAt: serverTimestamp(),
    updatedBy: user?.uid || null,
    updatedByName: user?.displayName || user?.email || null,
  };
  const isNew = !id;
  if (isNew) {
    audit.createdAt = serverTimestamp();
    audit.createdBy = user?.uid || null;
    audit.createdByName = user?.displayName || user?.email || null;
  }
  await setDoc(ref, { ...data, ...audit }, { merge: !isNew });
  return ref.id;
}

// Soft delete (nunca delete físico)
export async function fsSoftDelete(cid, colName, id, user, reason = "") {
  return fsSet(cid, colName, id, {
    deletedAt: serverTimestamp(),
    deletedBy: user?.uid || null,
    deletedReason: sanitizeString(reason, 500),
  }, user);
}

// Transacción genérica (para consecutivos, saldos, etc.)
export async function fsTransaction(fn) {
  return runTransaction(getFirebaseDb(), fn);
}

// Batch write masivo
export function fsBatch() {
  return writeBatch(getFirebaseDb());
}

// Audit trail: registrar acción en /companies/{cid}/history
export async function withHistory(cid, action, user, payload = {}) {
  try {
    await addDoc(tcol(cid, "history"), {
      action: sanitizeString(action, 100),
      uid: user?.uid || null,
      userName: user?.displayName || user?.email || null,
      payload: payload || {},
      createdAt: serverTimestamp(),
    });
  } catch (e) {
    console.warn("[withHistory] no se pudo guardar audit", e);
  }
}

// ============================================================
// 4. Auth
// ============================================================

export async function authLoginEmail(email, password) {
  const cleanEmail = sanitizeEmail(email);
  if (!cleanEmail) throw new Error("Email inválido");
  return signInWithEmailAndPassword(getFirebaseAuth(), cleanEmail, password);
}

export async function authRegisterEmail(email, password, displayName) {
  const cleanEmail = sanitizeEmail(email);
  if (!cleanEmail) throw new Error("Email inválido");
  const cred = await createUserWithEmailAndPassword(getFirebaseAuth(), cleanEmail, password);
  if (displayName) {
    await updateProfile(cred.user, { displayName: sanitizeString(displayName, 100) });
  }
  // Crear /users/{uid}
  await setDoc(doc(getFirebaseDb(), "users", cred.user.uid), {
    email: cleanEmail,
    displayName: sanitizeString(displayName || "", 100),
    companyIds: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
  return cred;
}

export async function authLoginGoogle() {
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(getFirebaseAuth(), provider);
  // Asegurar perfil
  await setDoc(doc(getFirebaseDb(), "users", cred.user.uid), {
    email: cred.user.email || "",
    displayName: cred.user.displayName || "",
    photoURL: cred.user.photoURL || "",
    updatedAt: serverTimestamp(),
    createdAt: serverTimestamp(),
  }, { merge: true });
  return cred;
}

export async function authResetPassword(email) {
  const cleanEmail = sanitizeEmail(email);
  if (!cleanEmail) throw new Error("Email inválido");
  return sendPasswordResetEmail(getFirebaseAuth(), cleanEmail);
}

export async function authLogout() {
  return signOut(getFirebaseAuth());
}

export function useAuthUser() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const auth = getFirebaseAuth();
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false); });
    return unsub;
  }, []);
  return { user, loading };
}

// ============================================================
// 5. CompanyContext (empresa activa)
// ============================================================

const CompanyCtx = createContext(null);

export function CompanyProvider({ children, user }) {
  const [companies, setCompanies] = useState([]); // empresas del usuario
  const [activeCid, setActiveCid] = useState(null);
  const [member, setMember] = useState(null); // membership del usuario en la empresa activa
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cargar lista de empresas del usuario desde /users/{uid}.companyIds
  useEffect(() => {
    if (!user) { setCompanies([]); setActiveCid(null); setLoading(false); return; }
    const ref = doc(getFirebaseDb(), "users", user.uid);
    const unsub = onSnapshot(ref, async (snap) => {
      const data = snap.exists() ? snap.data() : {};
      const ids = Array.isArray(data.companyIds) ? data.companyIds : [];
      if (ids.length === 0) {
        setCompanies([]); setActiveCid(null); setLoading(false); return;
      }
      // Cargar metadata de cada empresa
      const cos = [];
      for (const cid of ids) {
        try {
          const cSnap = await getDoc(doc(getFirebaseDb(), "companies", cid));
          if (cSnap.exists()) cos.push({ id: cSnap.id, ...cSnap.data() });
        } catch {}
      }
      setCompanies(cos);
      // Si no hay activa o la activa ya no está, escoger la primera
      const saved = typeof window !== "undefined" ? localStorage.getItem("eti_active_cid") : null;
      const next = (saved && ids.includes(saved)) ? saved : ids[0];
      setActiveCid(next || null);
      setLoading(false);
    });
    return unsub;
  }, [user?.uid]);

  // Listener a la empresa activa
  useEffect(() => {
    if (!activeCid) { setCompany(null); return; }
    const unsub = onSnapshot(doc(getFirebaseDb(), "companies", activeCid), (snap) => {
      setCompany(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    });
    return unsub;
  }, [activeCid]);

  // Listener al membership del usuario en esa empresa
  useEffect(() => {
    if (!activeCid || !user) { setMember(null); return; }
    const unsub = onSnapshot(
      doc(getFirebaseDb(), "companies", activeCid, "members", user.uid),
      (snap) => setMember(snap.exists() ? { id: snap.id, ...snap.data() } : null)
    );
    return unsub;
  }, [activeCid, user?.uid]);

  const switchCompany = useCallback((cid) => {
    if (typeof window !== "undefined") localStorage.setItem("eti_active_cid", cid);
    setActiveCid(cid);
  }, []);

  const value = useMemo(() => ({
    companies, activeCid, company, member, loading, switchCompany,
  }), [companies, activeCid, company, member, loading, switchCompany]);

  return <CompanyCtx.Provider value={value}>{children}</CompanyCtx.Provider>;
}

export const useCompany = () => {
  const ctx = useContext(CompanyCtx);
  if (!ctx) throw new Error("useCompany debe usarse dentro de <CompanyProvider>");
  return ctx;
};

// ============================================================
// 6. Sistema de permisos (can)
// ============================================================
// Modelo: cada miembro tiene rol; cada rol tiene un set de permisos (granPerms).
// En F0 los permisos van por rol con defaults; en F1 se pueden personalizar por empresa.

export const PERM_DEFAULTS = {
  owner:      { all: true },
  admin:      { all: true },
  supervisor: { products_read: true, products_write: true, sales_read: true, sales_create: true, customers_read: true, customers_write: true, inventory_read: true, inventory_write: true, reports_read: true },
  cashier:    { products_read: true, sales_read: true, sales_create: true, customers_read: true, customers_write: true, cash_open: true, cash_close: true, payments_receive: true },
  seller:     { products_read: true, customers_read: true, customers_write: true, sales_create: true, sales_read: true },
  warehouse:  { products_read: true, products_write: true, inventory_read: true, inventory_write: true, transfers: true, purchases_read: true, purchases_write: true },
  accountant: { sales_read: true, purchases_read: true, receivables_read: true, receivables_write: true, reports_read: true, payments_receive: true },
  viewer:     { products_read: true, sales_read: true, customers_read: true, inventory_read: true, reports_read: true },
};

export function can(member, action) {
  if (!member || !member.isActive) return false;
  const role = member.role;
  const defaults = PERM_DEFAULTS[role] || {};
  if (defaults.all) return true;
  // Si la empresa tiene overrides en member.permissions, ganan
  if (member.permissions && typeof member.permissions[action] === "boolean") {
    return member.permissions[action];
  }
  return Boolean(defaults[action]);
}

// ============================================================
// 7. Componentes UI reutilizables
// ============================================================

export function Btn({ children, variant = "primary", size = "md", onClick, disabled, type = "button", style, className = "", ...rest }) {
  const variants = {
    primary:   { bg: "#1853e6", color: "white", border: "#1853e6" },
    secondary: { bg: "#f1f5f9", color: "#0f172a", border: "#cbd5e1" },
    danger:    { bg: "#dc2626", color: "white", border: "#dc2626" },
    ghost:     { bg: "transparent", color: "#1853e6", border: "transparent" },
    success:   { bg: "#059669", color: "white", border: "#059669" },
  };
  const sizes = {
    sm: { padding: "0.375rem 0.75rem", fontSize: 13 },
    md: { padding: "0.5rem 1rem", fontSize: 14 },
    lg: { padding: "0.75rem 1.25rem", fontSize: 16 },
  };
  const v = variants[variant] || variants.primary;
  const s = sizes[size] || sizes.md;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={className}
      style={{
        background: v.bg, color: v.color, border: `1px solid ${v.border}`,
        borderRadius: 8, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
        opacity: disabled ? 0.55 : 1, transition: "opacity 0.15s",
        ...s, ...style,
      }}
      {...rest}
    >{children}</button>
  );
}

export function Badge({ children, color = "#64748b", bg = "#f1f5f9" }) {
  return (
    <span style={{
      display: "inline-block", padding: "2px 8px", borderRadius: 999,
      background: bg, color, fontSize: 12, fontWeight: 600,
    }}>{children}</span>
  );
}

export function Modal({ open, onClose, title, children, footer, maxWidth = 520 }) {
  if (!open) return null;
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)",
      display: "flex", alignItems: "center", justifyContent: "center",
      zIndex: 1000, padding: 16,
    }} onClick={onClose}>
      <div style={{
        background: "white", borderRadius: 12, maxWidth, width: "100%",
        maxHeight: "90vh", overflow: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
      }} onClick={(e) => e.stopPropagation()}>
        {title && (
          <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>{title}</h2>
            <button onClick={onClose} style={{ background: "transparent", border: 0, fontSize: 24, cursor: "pointer", color: "#64748b" }}>×</button>
          </div>
        )}
        <div style={{ padding: "1.25rem" }}>{children}</div>
        {footer && <div style={{ padding: "1rem 1.25rem", borderTop: "1px solid #e2e8f0", display: "flex", gap: 8, justifyContent: "flex-end" }}>{footer}</div>}
      </div>
    </div>
  );
}

export function Spinner({ size = 28, color = "#1853e6" }) {
  return (
    <div style={{
      width: size, height: size, border: `3px solid #e2e8f0`,
      borderTopColor: color, borderRadius: "50%",
      animation: "spin 0.8s linear infinite",
    }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export function EmptyState({ icon = "📭", title, hint, action }) {
  return (
    <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#64748b" }}>
      <div style={{ fontSize: 48, marginBottom: 8 }}>{icon}</div>
      <h3 style={{ margin: 0, fontSize: 18, color: "#0f172a" }}>{title}</h3>
      {hint && <p style={{ marginTop: 8, fontSize: 14 }}>{hint}</p>}
      {action && <div style={{ marginTop: 16 }}>{action}</div>}
    </div>
  );
}

// ============================================================
// 8. Sistema de notificaciones (toasts)
// ============================================================

const NotifyCtx = createContext(null);

export function NotifyProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((msg, type = "info", duration = 3500) => {
    const id = genId();
    setToasts((t) => [...t, { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), duration);
  }, []);

  const api = useMemo(() => ({
    info:    (m) => push(m, "info"),
    success: (m) => push(m, "success"),
    error:   (m) => push(m, "error"),
    warn:    (m) => push(m, "warn"),
  }), [push]);

  return (
    <NotifyCtx.Provider value={api}>
      {children}
      <div style={{ position: "fixed", top: 16, right: 16, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
        {toasts.map((t) => {
          const colors = {
            info:    { bg: "#dbeafe", border: "#1853e6", color: "#0c2a6e" },
            success: { bg: "#d1fae5", border: "#059669", color: "#064e3b" },
            error:   { bg: "#fee2e2", border: "#dc2626", color: "#7f1d1d" },
            warn:    { bg: "#fef3c7", border: "#d97706", color: "#78350f" },
          }[t.type] || { bg: "#f1f5f9", border: "#64748b", color: "#0f172a" };
          return (
            <div key={t.id} style={{
              background: colors.bg, color: colors.color, borderLeft: `4px solid ${colors.border}`,
              padding: "0.75rem 1rem", borderRadius: 8, minWidth: 240, maxWidth: 360,
              fontSize: 14, fontWeight: 500, boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
            }}>{t.msg}</div>
          );
        })}
      </div>
    </NotifyCtx.Provider>
  );
}

export const useNotify = () => {
  const ctx = useContext(NotifyCtx);
  if (!ctx) throw new Error("useNotify debe usarse dentro de <NotifyProvider>");
  return ctx;
};

// ============================================================
// 9. Hooks utilitarios
// ============================================================

export function useDebounce(value, delay = 300) {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

export function useIsMobile(breakpoint = 768) {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < breakpoint);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [breakpoint]);
  return isMobile;
}

// ============================================================
// 10. Utilidades de negocio (placeholders, se extienden en F1+)
// ============================================================

// Cálculo de rentabilidad por producto: (precio_venta - costo) / precio_venta
export function calcMargin(salePrice, cost) {
  const sp = Number(salePrice) || 0;
  const c  = Number(cost) || 0;
  if (sp <= 0) return 0;
  return ((sp - c) / sp) * 100; // % margen
}

// Aplicar margen a un costo para obtener precio sugerido
export function applyMargin(cost, marginPct) {
  const c = Number(cost) || 0;
  const m = Number(marginPct) || 0;
  if (m >= 100) return c; // evita división por cero
  return c / (1 - m / 100);
}
