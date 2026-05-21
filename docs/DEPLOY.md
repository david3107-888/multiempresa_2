# Despliegue de ETI Multiempresa

Guía paso a paso para llevar el proyecto a Firebase.

## Pre-requisitos

- Cuenta Firebase con facturación habilitada (Blaze plan) — necesario para Cloud Functions y App Hosting.
- Cuenta GCP asociada al mismo proyecto.
- Node.js 20 o superior.

## 1. Crear el proyecto Firebase

1. Ve a [console.firebase.google.com](https://console.firebase.google.com) → **Add project**.
2. Nombre sugerido: `eti-multiempresa` (o el que prefieras).
3. Habilita **Google Analytics** si quieres tracking (opcional).
4. Una vez creado, anota el **Project ID**.

## 2. Habilitar servicios

Dentro del proyecto Firebase, habilita:

| Servicio | Configuración |
|---|---|
| **Authentication** | Sign-in methods: Email/Password + Google |
| **Firestore Database** | Modo producción, región `us-central` o `nam5` (multi-region) |
| **Storage** | Mismo región que Firestore |
| **App Hosting** | Crear backend llamado `studio` |
| **Cloud Functions** | Plan Blaze obligatorio |

## 3. Web App config

En **Project settings → Your apps → Add app → Web**:

1. Registra una app llamada `eti-multiempresa-web`.
2. Copia el snippet de configuración. Te dará 6 valores:

```js
{
  apiKey: "AIza...",
  authDomain: "PROJECT.firebaseapp.com",
  projectId: "PROJECT",
  storageBucket: "PROJECT.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123:web:abc",
}
```

## 4. Configurar el repo local

```bash
# Clona o descomprime el zip
cd eti-multiempresa

# Variables de entorno
cp .env.example .env.local
# Pega los 6 valores en .env.local con el prefijo NEXT_PUBLIC_FIREBASE_*

# .firebaserc
# Edita y reemplaza REEMPLAZAR-CON-TU-PROJECT-ID con tu projectId

# Instalar dependencias
npm install
cd functions && npm install && cd ..
```

## 5. Login con Firebase CLI

```bash
npm install -g firebase-tools
firebase login
firebase projects:list   # confirma que ves tu proyecto
```

## 6. Desplegar reglas e índices PRIMERO

⚠️ **Crítico**: desplegar reglas antes que la app, o usuarios podrían quedar bloqueados al login.

```bash
npm run deploy:rules
```

Esto despliega:
- `firestore.rules` → reglas con tenant isolation
- `firestore.indexes.json` → índices compuestos
- `storage.rules` → reglas de storage

## 7. Desplegar Cloud Functions

```bash
cd functions
npm run build
cd ..
npm run deploy:functions
```

## 8. Desplegar la app (App Hosting)

### Opción A: Firebase Studio (más fácil)

1. Ve a [studio.firebase.google.com](https://studio.firebase.google.com).
2. **Import existing project** → conecta tu repo o sube zip.
3. En **Build settings**:
   - Framework: Next.js (auto-detectado)
   - Root directory: `/`
   - Backend: `studio`
4. En **Secrets**: agrega los 6 secrets `NEXT_PUBLIC_FIREBASE_*`. Firebase Studio te los pedirá según `apphosting.yaml`.
5. Click **Publish**.

### Opción B: CLI

```bash
# Crear secrets (uno por uno)
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_API_KEY
# (pega valor cuando lo pida)
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_PROJECT_ID
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
firebase apphosting:secrets:set NEXT_PUBLIC_FIREBASE_APP_ID

# Otorgar acceso al backend
firebase apphosting:secrets:grantaccess NEXT_PUBLIC_FIREBASE_API_KEY --backend studio
# (repetir para cada secret)

# Rollout
firebase apphosting:rollouts:create studio
```

## 9. Verificar despliegue

1. Visita la URL que te dio Firebase Studio (algo como `https://studio--PROJECT.us-central1.hosted.app`).
2. Deberías ver la pantalla de **Login**.
3. Crea una cuenta de prueba con email.
4. Te llevará al **Onboarding** → crea una empresa de prueba.
5. Deberías ver el dashboard con el nombre de la empresa.

## 10. Verificación de seguridad

Con dos navegadores distintos:

1. Cuenta A → crea Empresa A → crea producto X.
2. Cuenta B → crea Empresa B → **no debería poder ver el producto X**.
3. Abre la consola del navegador en Cuenta B y ejecuta:
   ```js
   firebase.firestore().collection('companies/EMPRESA_A_ID/products').get()
   ```
   Debe fallar con `permission-denied`.

Si pasa esa prueba, el tenant isolation funciona. ✅

## Costo aproximado (estimación)

Para una empresa con ~10 usuarios y ~1000 ventas/mes:

| Servicio | Costo mensual aprox |
|---|---|
| Firestore (reads, writes, storage) | $5–15 |
| App Hosting (Cloud Run, minInstances:1) | $10–25 |
| Cloud Functions | $0–5 |
| Storage | $0–2 |
| Auth | $0 (gratis hasta 50K MAU) |
| **Total** | **~$15–50/mes por proyecto** |

Para múltiples empresas en el mismo proyecto Firebase, el costo crece con el uso, no con el número de empresas (al ser todas multi-tenant).

## Troubleshooting

**Error "permission-denied" al login:**
- ¿Desplegaste las reglas? `npm run deploy:rules`
- ¿El usuario existe en `/users/{uid}`? La función `authRegisterEmail` debería crearlo automáticamente.

**Build falla en App Hosting:**
- Revisa que los 6 secrets `NEXT_PUBLIC_FIREBASE_*` estén creados y con acceso al backend.

**Cloud Function no se ejecuta:**
- ¿Tienes plan Blaze (con facturación)?
- Revisa logs: `firebase functions:log`
