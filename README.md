# ETI Multiempresa

> POS multi-tenant para retail, farmacias, ferreterías, restaurantes y cualquier negocio.
> Stack: Next.js 15 · Firebase 11 · TypeScript · TailwindCSS.

## 🎯 Características

- **Multi-tenant real**: cada empresa tiene sus datos aislados a nivel de reglas Firestore.
- **Roles granulares**: owner, admin, supervisor, cashier, seller, warehouse, accountant, viewer.
- **POS preparado**: códigos de barras, QR, lectura manual y báscula (Web Serial).
- **Hardware**: impresión POS (térmica 58/80 mm), conexión a báscula vía Web Serial.
- **Unidades de medida**: unidad, kg, g, lb, lt, ml, m, caja, paquete, docena, custom.
- **Sucursales y bodegas**: traslados entre bodegas de la misma empresa.
- **Multi-pago**: efectivo, tarjetas, Nequi, Daviplata, transferencia, crédito cliente.
- **Cierre de caja**: apertura, ventas, arqueo, cierre con diferencias.
- **Cartera crédito**: control de cuentas por cobrar con días vencidos.
- **Rentabilidad por producto**: margen automático, sugerencia de precio.
- **API REST `/api/v1/*`**: integración con sistemas externos.
- **PWA + Android TWA**: instalable, funciona offline.
- **IA con Genkit/Gemini** (en F4): predicción de demanda, productos de baja rotación.

## 🚀 Estado actual: Fase F0

| Fase | Contenido | Estado |
|---|---|---|
| **F0** | Base multi-tenant: auth, onboarding, selector empresa, layout, API base | ✅ Listo |
| F1 | Productos, clientes, inventario, usuarios, permisos granulares | ⏳ Próximo |
| F2 | POS de venta, compras, cierre caja, medios de pago, impresión | ⏳ |
| F3 | Cartera, rentabilidad, presupuestos, reportes ventas | ⏳ |
| F4 | DIAN (Colombia), fidelidad, devoluciones, IA, TWA Android | ⏳ |

## 📁 Estructura

```
eti-multiempresa/
├── firebase.json                # config Firebase
├── firestore.rules              # ⚠️ tenant isolation crítico
├── firestore.indexes.json       # índices compuestos
├── storage.rules                # control de uploads
├── apphosting.yaml              # Cloud Run (App Hosting)
├── next.config.mjs              # headers seguridad + CSP
├── package.json
├── src/
│   ├── app/
│   │   ├── layout.tsx           # root layout
│   │   ├── page.tsx             # redirige a /app
│   │   ├── globals.css
│   │   ├── api/v1/              # API REST para integraciones
│   │   │   ├── health/route.ts
│   │   │   └── README.md
│   │   └── app/                 # toda la app
│   │       ├── App.jsx          # orquestador
│   │       ├── shared.js        # 🔑 hub central (auth, firestore, ui, ctx)
│   │       ├── Login.jsx
│   │       ├── Onboarding.jsx   # crear empresa
│   │       ├── SelectorEmpresa.jsx
│   │       └── Layout.jsx
│   └── lib/
│       ├── firebase.ts          # init Firebase
│       ├── sanitize.ts          # XSS prevention
│       └── api-auth.ts          # auth para route handlers
├── functions/                   # Cloud Functions
│   └── src/
│       ├── index.ts             # sync membership → users.companyIds
│       └── health.ts
└── public/
    └── manifest.json            # PWA
```

## ⚙️ Setup local

```bash
# 1. Instalar
npm install
cd functions && npm install && cd ..

# 2. Variables de entorno
cp .env.example .env.local
# Edita .env.local con tus claves Firebase

# 3. .firebaserc
# Edita el archivo y reemplaza el project ID

# 4. Correr en local
npm run dev   # http://localhost:9002
```

## 🔥 Despliegue a Firebase

### Opción A: Firebase Studio (recomendado)

1. Ve a [studio.firebase.google.com](https://studio.firebase.google.com).
2. Importa el repositorio (o sube esta carpeta como zip).
3. Conecta el backend a tu proyecto Firebase.
4. En **Build settings**, agrega los secrets de `.env.example`.
5. Click en **Publish**.

### Opción B: CLI

```bash
# Reglas + índices + storage rules
npm run deploy:rules

# Cloud Functions
cd functions && npm run build && cd ..
npm run deploy:functions

# App (App Hosting)
firebase apphosting:rollouts:create studio
```

Ver detalles en `docs/DEPLOY.md`.

## 🔒 Seguridad

Este proyecto implementa el skill **firebase-secure-deploy**:

- ✅ Firestore rules con **deny-by-default**
- ✅ Tenant isolation por `isMember(cid)` en cada subcolección
- ✅ Soft delete (campo `deletedAt`) — nunca borrado físico
- ✅ Audit trail en `/companies/{cid}/history`
- ✅ Headers HSTS, CSP, X-Frame-Options, X-Content-Type-Options
- ✅ Sanitización de inputs (escape HTML, normalización)
- ✅ API keys hasheadas (sha256) — nunca en cliente
- ✅ Storage rules con límite de tamaño (5 MB) y tipo MIME

## 🧩 Modelo de datos

```
/users/{uid}                              # perfil global del usuario
  - email, displayName, companyIds[]

/companies/{cid}                          # empresa (tenant)
  - name, sector, legalId, country, currency, ownerUid

  /members/{uid}                          # membership + rol
    - role, isActive, permissions?

  /branches/{id}                          # sucursales
  /warehouses/{id}                        # bodegas
  /products/{id}                          # catálogo
  /customers/{id}                         # clientes
  /suppliers/{id}                         # proveedores
  /sales/{id}                             # ventas (inmutables tras crear)
  /purchases/{id}                         # compras
  /inventory/{id}                         # saldos por bodega/producto
  /stockMovements/{id}                    # movimientos (audit trail)
  /cashSessions/{id}                      # apertura/cierre caja
  /receivables/{id}                       # cartera crédito
  /budgets/{id}                           # presupuestos
  /config/{docId}                         # config por empresa
  /history/{id}                           # audit trail global

/apiKeys/{keyId}                          # API keys (solo backend)
/counters/{id}                            # consecutivos (solo backend)
```

## 📜 Licencia

Privado · uso interno ETI Systems.
