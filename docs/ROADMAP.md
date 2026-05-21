# ROADMAP — ETI Multiempresa

## ✅ F0 — Base multi-tenant (LISTO)

- Auth (email + Google)
- Onboarding: crear empresa con sector, sucursal y bodega principal
- Multi-tenancy: aislamiento por reglas Firestore
- Selector de empresa (un usuario puede pertenecer a varias)
- Layout con sidebar + header
- 8 roles definidos: owner, admin, supervisor, cashier, seller, warehouse, accountant, viewer
- Sistema `can(member, action)` para permisos por rol
- Audit trail (`withHistory`) y soft delete
- API REST `/api/v1/health` activo
- PWA manifest
- Cloud Functions: sync member → companyIds
- Headers de seguridad (CSP, HSTS, etc.)
- Sanitización de inputs

## ⏳ F1 — Maestras y Configuración (siguiente)

| Módulo | Detalle |
|---|---|
| **Usuarios** | Invitar miembros por código, asignar rol, desactivar, ver historial |
| **Permisos granulares UI** | Override por miembro: editar checkboxes por acción |
| **Sucursales** | CRUD: nombre, dirección, teléfono, ciudad |
| **Bodegas** | CRUD: vinculadas a sucursal, tipos (principal, devoluciones, daños) |
| **Unidades de medida** | CRUD: agregar custom (rollos, metros lineales, etc.) |
| **Categorías de producto** | CRUD + jerarquía padre-hijo |
| **Productos** | CRUD completo: barcode, costo, precio, IVA, unidad, peso, fotos |
| **Clientes** | Maestra: NIT/cédula, contacto, cupo crédito, días plazo |
| **Proveedores** | Maestra: contacto, condiciones de pago |
| **Medios de pago** | CRUD: efectivo, tarjeta, transferencia, billeteras digitales |
| **Impuestos** | IVA por categoría, retenciones |
| **Inventario inicial** | Carga masiva CSV/Excel |
| **Configuración empresa** | Logo, datos legales, prefijos consecutivos, terminos |

**API REST F1:**
- `GET/POST /api/v1/products`
- `GET/POST /api/v1/customers`
- `GET /api/v1/inventory`
- Sistema de API keys con scopes

**Estimado:** 2-3 sesiones de trabajo.

## ⏳ F2 — Operación POS

| Módulo | Detalle |
|---|---|
| **POS Venta** | Pantalla táctil: buscar por código de barras, QR, manual, scroll catálogo |
| **Báscula** | Lectura por Web Serial API (reutilizar tu integración previa) |
| **Códigos de barras pesables** | Decodificación de EAN-13 con peso embebido (`2XXXXX-PPPPPP-C`) |
| **Multipago** | Una venta con varios medios de pago (ej: $50K efectivo + $30K Nequi) |
| **Devoluciones / Notas crédito** | Devolución total o parcial de venta |
| **Compras** | Recepción de mercancía, actualiza inventario y costo promedio |
| **Traslados entre bodegas** | Doble movimiento atómico |
| **Apertura de caja** | Monto inicial, usuario, sucursal |
| **Cierre de caja** | Conteo por denominación, comparación con teórico, diferencias |
| **Egresos de caja** | Pago a proveedores, gastos varios |
| **Impresión POS térmica** | Recibo 58mm/80mm vía Web USB o impresión nativa |

## ⏳ F3 — Financiero y Reportes

| Módulo | Detalle |
|---|---|
| **Cartera crédito** | Estados de cuenta, edades de saldos, recordatorios |
| **Recibos de caja** | Aplicar pagos a facturas pendientes |
| **Rentabilidad por producto** | Costo promedio móvil vs precio venta, margen real |
| **Presupuestos de venta** | Por vendedor, mes, sucursal, producto |
| **Reportes de venta** | Por día/semana/mes, top productos, top clientes, comparativo |
| **Dashboards por rol** | Cajero ve sus ventas, dueño ve todo |
| **Exportación Excel/PDF** | Todo reporte exportable |

## ⏳ F4 — Avanzado e Integraciones

| Módulo | Detalle |
|---|---|
| **Facturación electrónica DIAN** | Integración con Factus o Siigo (Colombia) |
| **Programa de fidelidad** | Puntos por compra, redención, niveles |
| **Promociones** | 2x1, descuento por categoría, combos, happy hour |
| **Productos compuestos** | Recetas, kits, descuento automático de insumos |
| **Mesas / Comandas** | Para sector restaurante (opcional por empresa) |
| **WhatsApp Business** | Notificaciones de venta, cuentas por cobrar |
| **App móvil bodega** | TWA Android con cámara para escanear |
| **IA con Genkit/Gemini** | Predicción de demanda, productos de baja rotación, sugerencias |
| **Multi-moneda** | Soporte real para empresas que venden en USD/MXN/PEN |
| **Webhooks salientes** | Notificar sistemas externos en eventos clave |
| **Modo offline robusto** | IndexedDB con sync diferido |

## Notas técnicas

- Cada fase debe pasar el checklist de seguridad antes de cerrarse.
- Antes de cada deploy a producción: backup de Firestore.
- Antes de modificar reglas: probar con emulator y dos cuentas.
- Cada módulo nuevo debe agregarse en: `MODS` (shared.js) + switch en `App.jsx` + reglas Firestore + permisos en `PERM_DEFAULTS`.
