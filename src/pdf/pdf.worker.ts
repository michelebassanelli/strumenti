import "./workerPolyfill";

import { pdf } from "@react-pdf/renderer";
import RapportinoPdfDocument from "./RapportinoPdfDocument";
import type { RapportinoDetail } from "../types/rapportino";
import React from "react";

export type WorkerRequest = {
  type: "GENERATE_PDF";
  data: RapportinoDetail;
};

export type WorkerResponse =
  | { success: true; blob: Blob }
  | { success: false; error: string };

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { type, data } = event.data || {};
  if (type !== "GENERATE_PDF" || !data) {
    return;
  }

  const t0 = performance.now();
  console.log(`[PDF-WORKER] Ricevuta richiesta generazione PDF per rapportino: ${data.id}`);

  try {
    const element = React.createElement(RapportinoPdfDocument, { data }) as unknown as Parameters<typeof pdf>[0];
    const docInstance = pdf(element);
    const blob = await docInstance.toBlob();
    const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
    console.log(`[PDF-WORKER] PDF generato in background thread in ${elapsed}s (${(blob.size / 1024).toFixed(1)} KB)`);

    const response: WorkerResponse = { success: true, blob };
    self.postMessage(response);
  } catch (error) {
    console.error("[PDF-WORKER] Errore durante rendering PDF:", error);
    const response: WorkerResponse = {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
    self.postMessage(response);
  }
};
