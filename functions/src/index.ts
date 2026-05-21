/**
 * ETI Multiempresa — Cloud Functions
 *
 * F0: handlers básicos para mantener integridad multi-tenant.
 * F1+: emisión de API keys, invitaciones por código, consecutivos, webhooks.
 */
import { onDocumentCreated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { setGlobalOptions } from "firebase-functions/v2";
import * as admin from "firebase-admin";

admin.initializeApp();
setGlobalOptions({ region: "us-central1", maxInstances: 10 });

const db = admin.firestore();

/**
 * Cuando se crea un nuevo member en /companies/{cid}/members/{uid},
 * agregar ese cid a /users/{uid}.companyIds (idempotente).
 */
export const onMemberCreated = onDocumentCreated(
  "companies/{cid}/members/{uid}",
  async (event) => {
    const { cid, uid } = event.params;
    try {
      await db.collection("users").doc(uid).set(
        {
          companyIds: admin.firestore.FieldValue.arrayUnion(cid),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
      console.log(`[onMemberCreated] Linked user ${uid} → company ${cid}`);
    } catch (e) {
      console.error("[onMemberCreated] error:", e);
    }
  }
);

/**
 * Cuando se desactiva un member (isActive: false), no removemos de companyIds
 * porque seguimos queriendo que aparezca en su selector (con estado "suspendido").
 * Si se reactiva, todo sigue funcionando.
 *
 * Si en el futuro queremos remover, descomentar la sección correspondiente.
 */
export const onMemberWritten = onDocumentWritten(
  "companies/{cid}/members/{uid}",
  async (event) => {
    const after = event.data?.after.data();
    if (!after) return;
    // Sync custom claims si en el futuro queremos usarlos
    // (en F0 no usamos claims; las rules leen del doc member directamente)
  }
);

/**
 * Health check HTTP — útil para monitoreo externo.
 */
export { healthCheck } from "./health";
