# Reglas de IA — ETI Multiempresa

Este archivo le da contexto a Gemini (asistente de Firebase Studio) sobre el proyecto.

## Sobre el proyecto

- **Nombre:** ETI Multiempresa
- **Tipo:** POS multi-tenant (Point of Sale) para retail, farmacias, ferreterías, restaurantes y cualquier negocio.
- **Stack:** Next.js 15 (App Router) · React 18 · TypeScript + JSX · TailwindCSS · Firebase 11 (Auth, Firestore, Storage, App Hosting, Functions Node 20).
- **Idioma de UI y comentarios:** español (es-CO). Moneda principal: COP.
- **Fase actual:** F0 — base multi-tenant.

## Convenciones obligatorias

1. **Multi-tenancy:** todo dato de negocio vive bajo `/companies/{cid}/...`. NUNCA generar queries directas a colecciones raíz para datos de negocio. Usar siempre los wrappers `fsListen`, `fsListenQuery`, `fsSet`, `fsGet` definidos en `src/app/app/shared.js` que reciben `cid` como primer parámetro.
2. **Seguridad:** cada vez que se agregue una nueva subcolección bajo `/companies/{cid}/...`, agregar su regla correspondiente en `firestore.rules`. Sin regla → la subcolección no funciona porque hay un catch-all `deny`.
3. **Soft delete:** nunca usar `deleteDoc`. Usar `fsSoftDelete` que marca `deletedAt` + `deletedBy` + `deletedReason`.
4. **Audit trail:** operaciones sensibles (ventas, anulaciones, cambios de precio, etc.) deben llamar a `withHistory(cid, action, user, payload)`.
5. **Sanitización:** todo input del usuario se pasa por `sanitizeString`, `sanitizeEmail`, `sanitizeBarcode` o `sanitizeNumber` desde `src/lib/sanitize.ts`.
6. **Permisos:** usar `can(member, "action_id")` para mostrar/ocultar botones. La función vive en `shared.js`.
7. **Formato monetario:** usar `fmt(numero)` para COP, nunca `toFixed`. Cantidades con `fmtQty`.
8. **No usar localStorage para datos de negocio.** Solo para preferencias de UI (ej. empresa activa).

## Estructura

```
src/app/
├── api/v1/              ← API REST pública (route handlers con X-Api-Key)
├── app/
│   ├── App.jsx          ← orquestador delgado (NO meter lógica de módulos aquí)
│   ├── shared.js        ← hub central: helpers, hooks, UI, context. AÑADIR helpers aquí.
│   ├── Login.jsx        ← autenticación
│   ├── Onboarding.jsx   ← crear empresa
│   ├── Layout.jsx       ← shell con sidebar
│   └── SelectorEmpresa.jsx
src/lib/
├── firebase.ts          ← init Firebase (singleton)
├── sanitize.ts          ← prevención XSS
└── api-auth.ts          ← validación de X-Api-Key para /api/v1/*

functions/src/           ← Cloud Functions (Node 20, TypeScript)
firestore.rules          ← reglas con tenant isolation
firestore.indexes.json   ← índices compuestos
storage.rules
apphosting.yaml          ← config Cloud Run
```

## Cómo agregar un módulo nuevo (importante)

Tocar EXACTAMENTE estos 4 lugares (saltarse uno = módulo silenciosamente roto):

1. **`src/app/app/shared.js` → constante `MODS`:** agregar `{ id, label, icon, roles }`.
2. **`src/app/app/App.jsx` → componente `Shell`:** agregar `{active === "miModulo" && <MiModulo />}`.
3. **`firestore.rules`:** agregar el bloque `match /companies/{cid}/miColeccion/{id} { ... }`.
4. **`shared.js` → `PERM_DEFAULTS`:** asignar permisos por rol al módulo nuevo.

## Stack y librerías permitidas

- React 18 funcional + hooks (no class components).
- Firebase v11 (modular): `import { collection, doc } from "firebase/firestore"`.
- Zod para validaciones complejas (ya está en deps).
- Tailwind para clases utilitarias. Para estilos puntuales: `style={{}}` inline.

## NO hacer

- ❌ No usar `dangerouslySetInnerHTML` sin DOMPurify.
- ❌ No hardcodear roles distintos a los definidos en `ROLES` de `shared.js`.
- ❌ No traer colecciones enteras sin filtros (usar paginación o filtros de fecha).
- ❌ No exponer claves privadas en el cliente — solo prefijo `NEXT_PUBLIC_` para claves seguras.
- ❌ No mezclar lógica de empresas distintas (cada query SIEMPRE filtra por `cid`).
- ❌ No tocar `/users/{uid}` para datos de negocio — ese doc es solo el perfil global con `companyIds[]`.

## Comandos útiles

- `npm run dev` — desarrollo local en puerto 9002 (Studio asigna automático).
- `npm run build` — build de producción.
- `npm run deploy:rules` — desplegar reglas y índices Firestore.
- `npm run deploy:functions` — desplegar Cloud Functions.
- `firebase apphosting:rollouts:create studio` — desplegar la app.
