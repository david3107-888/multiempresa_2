# ETI Multiempresa — API REST v1

API REST para integraciones externas (tienda online, ERP, facturador electrónico, etc.).

## Estado

**Fase F0:** sólo `/api/v1/health` está activo.
Los endpoints de negocio (`/products`, `/sales`, `/customers`, etc.) se implementan en F1.

## Autenticación

Toda llamada a `/api/v1/*` (excepto `/health`) requiere header:

```
X-Api-Key: <clave_emitida_para_la_empresa>
```

Las API keys se emiten desde el módulo **Configuración → Integraciones** dentro de la app.
Cada key:

- Pertenece a UNA empresa (companyId).
- Tiene scopes: `products:read`, `products:write`, `sales:read`, etc.
- Se almacena hasheada (sha256) en Firestore `/apiKeys/{keyId}`.
- Se puede revocar con un click.

## Endpoints previstos (F1)

| Método | Ruta | Descripción |
|---|---|---|
| GET  | `/api/v1/health` | Estado del servicio (público, sin auth) |
| GET  | `/api/v1/companies/me` | Datos de la empresa asociada a la key |
| GET  | `/api/v1/products` | Listar productos (paginado) |
| POST | `/api/v1/products` | Crear/actualizar producto |
| GET  | `/api/v1/customers` | Listar clientes |
| GET  | `/api/v1/sales` | Listar ventas (con filtros de fecha) |
| POST | `/api/v1/sales` | Registrar venta desde sistema externo |
| GET  | `/api/v1/inventory` | Saldos de inventario |
| POST | `/api/v1/inventory/movements` | Registrar movimiento |
| POST | `/api/v1/webhooks/register` | Suscribir webhook (notificaciones push) |

## Webhooks (F2)

Tu sistema externo puede recibir notificaciones HTTP cuando ocurre un evento:

- `sale.created`, `sale.voided`
- `product.updated`, `product.lowStock`
- `payment.received`

Cada webhook se firma con HMAC-SHA256 usando un secret compartido.

## Rate limiting

- 60 requests/min por API key (F1).
- 429 Too Many Requests cuando se excede.
- Limites configurables por empresa.

## Versionado

Política: cambios breaking → nueva versión `/api/v2/...`. La v1 se mantendrá al menos 12 meses tras la salida de v2.
