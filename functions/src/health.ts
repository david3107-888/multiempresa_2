import { onRequest } from "firebase-functions/v2/https";

export const healthCheck = onRequest(
  { region: "us-central1", cors: true, invoker: "public" },
  (req, res) => {
    res.status(200).json({
      ok: true,
      service: "eti-multiempresa-functions",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
    });
  }
);
