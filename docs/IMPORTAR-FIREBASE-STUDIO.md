# Cómo importar ETI Multiempresa en Firebase Studio

> Tu workspace anterior quedó vacío porque Firebase Studio creó un proyecto en blanco con la plantilla por defecto, no leyó el zip. Esta guía te lleva por el camino correcto.

## Resumen rápido

Firebase Studio tiene **4 formas** de empezar un proyecto:

| Opción | Cuándo usarla |
|---|---|
| 🤖 **App Prototyping agent** (prompt de IA) | Para crear algo desde cero con descripción |
| 📁 **Import a project** | ⭐ **Para tu caso** — sube zip o conecta GitHub |
| 🎨 **Import from Figma** | Para empezar de un diseño Figma |
| 📋 **Templates** | Para arrancar con plantillas pre-armadas |

Tú necesitas la **#2: Import a project**.

---

## Camino A — Subir el ZIP (lo más rápido)

1. Entra a **[studio.firebase.google.com](https://studio.firebase.google.com)**.
2. En la pantalla principal verás el campo del prompt y abajo varios botones. Click en **"Import a project"** (también puede aparecer como "Get started with an existing project" o un ícono de carpeta ↑).
3. Te aparecerán 3 sub-opciones:
   - Import from source control
   - **Upload project** ← elige esta
   - Import from Figma
4. Click en **"Upload project"** y arrastra/selecciona el archivo `eti-multiempresa-f0.zip`.
5. **DEJA DESMARCADA** la casilla "This is a Flutter app".
6. Click en **"Import"**.

### Qué pasará después del import

- El workspace abrirá con todos los archivos a la vista (verás `src/`, `firebase.json`, `package.json`, etc.).
- Gracias al archivo `.idx/dev.nix` que ahora incluí, **Firebase Studio instalará `npm install` automáticamente** la primera vez.
- En la terminal verás "Running onCreate hooks..." durante 1-2 min.
- Cuando termine, abrirá automáticamente el README y el archivo principal.
- Verás una vista previa web (Preview) en el lado derecho.

---

## Camino B — Importar desde GitHub (recomendado a largo plazo)

Mejor opción porque tu código queda versionado y sobrevive al sunset de Firebase Studio.

### Paso 1: Subir el zip a GitHub
1. Ve a [github.com/new](https://github.com/new) y crea un repo privado llamado `eti-multiempresa`.
2. En tu PC, descomprime el zip.
3. Abre una terminal en esa carpeta y ejecuta:
   ```bash
   git init
   git add .
   git commit -m "Initial commit — ETI Multiempresa F0"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/eti-multiempresa.git
   git push -u origin main
   ```
   (GitHub te pedirá usuario y un Personal Access Token; lo creas en Settings → Developer settings → Tokens)

### Paso 2: Import desde Firebase Studio
1. En studio.firebase.google.com → **Import a project** → **Import from source control**.
2. Elige **GitHub** → autoriza con tu cuenta.
3. Selecciona el repo `eti-multiempresa`.
4. Click **Import**.
5. Igual que el Camino A, `npm install` corre automáticamente.

---

## Después de importar (los dos caminos)

### 1. Configurar variables de entorno

En la terminal de Firebase Studio:

```bash
cp .env.example .env.local
```

Luego abre `.env.local` y pega los 6 valores de tu proyecto Firebase
(Project settings → General → Your apps → Web app → Firebase SDK snippet).

### 2. Configurar el Project ID

Edita `.firebaserc` y reemplaza `REEMPLAZAR-CON-TU-PROJECT-ID` con tu Project ID real.

### 3. Login a Firebase

En la terminal:
```bash
firebase login --no-localhost
# Sigue el link y pega el código
firebase use --add
# Elige tu proyecto
```

### 4. Desplegar reglas (CRÍTICO antes de probar la app)

```bash
npm run deploy:rules
```

### 5. Probar la app

En la terminal:
```bash
npm run dev
```

Firebase Studio abrirá automáticamente la Preview. Deberías ver la pantalla de login.

### 6. Desplegar a producción

```bash
firebase apphosting:rollouts:create studio
```

---

## Si algo falla

| Síntoma | Solución |
|---|---|
| Workspace vacío con solo `.idx/`, `.oops`, `error.log` | Repetir import — elegiste "App Prototyping" sin querer |
| `npm install` falla | En terminal: `rm -rf node_modules package-lock.json && npm install` |
| Preview no carga | Verifica que `.env.local` exista con los 6 valores `NEXT_PUBLIC_FIREBASE_*` |
| "permission-denied" en login | Falta desplegar reglas: `npm run deploy:rules` |
| Banner naranja de "sunset" | Tu workspace seguirá funcionando hasta marzo 2027 |

---

## ¿Y después de que Firebase Studio cierre?

Tu proyecto **NO depende** de Firebase Studio. El stack es Next.js + Firebase estándar, así que puedes:

- Seguir desarrollando en VS Code local con `npm run dev`.
- O migrar a **Google Antigravity** (la sucesora oficial, gratis).
- O usar **Google AI Studio** con sync a GitHub (un click de Publish).

Todo lo que ya esté desplegado en Firebase App Hosting / Firestore **sigue funcionando para siempre** — solo cambia el editor.

Por eso recomiendo el **Camino B (GitHub)**: tu código vive ahí y los editores son intercambiables.
