import type { RapportinoDetail } from "../types/rapportino";
import type { WorkerRequest, WorkerResponse } from "./pdf.worker";
export { RapportinoPdfDocument } from "./RapportinoPdfDocument";

/**
 * Esegue la compilazione del PDF all'interno di un Web Worker in background.
 * L'interfaccia utente (UI) rimane fluida e reattiva al 100% durante tutta la generazione.
 */
export const generatePdfInWorker = (data: RapportinoDetail): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./pdf.worker.ts", import.meta.url), {
      type: "module",
    });

    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error("Timeout durante la generazione del PDF (tempo limite superato)."));
    }, 20000);

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      clearTimeout(timeout);
      worker.terminate();
      if (event.data.success) {
        resolve(event.data.blob);
      } else {
        reject(new Error(event.data.error));
      }
    };

    worker.onerror = (err: ErrorEvent) => {
      clearTimeout(timeout);
      console.error("[PDF-CLIENT] Errore del Web Worker:", {
        message: err.message,
        filename: err.filename,
        lineno: err.lineno,
        colno: err.colno,
        error: err.error,
      });
      worker.terminate();
      reject(new Error(err.message || "Errore sconosciuto durante l'elaborazione del Web Worker"));
    };

    const request: WorkerRequest = { type: "GENERATE_PDF", data };
    worker.postMessage(request);
  });
};

/**
 * Genera il PDF del rapportino delegando il calcolo al Web Worker
 * e apre il file in una nuova scheda o avvia il download.
 */
export const generateRapportinoPdf = async (data: RapportinoDetail): Promise<void> => {
  console.group("[PDF-GEN] Inizio elaborazione PDF tramite Web Worker");
  console.log("[PDF-GEN] Invio dati al worker per rapportino:", data.id);

  const t0 = performance.now();
  const blob = await generatePdfInWorker(data);
  const elapsed = ((performance.now() - t0) / 1000).toFixed(2);
  console.log(`[PDF-GEN] Blob ricevuto dal worker in ${elapsed}s. Dimensione: ${(blob.size / 1024).toFixed(1)} KB`);

  const url = URL.createObjectURL(blob);
  console.log("[PDF-GEN] ObjectURL creato:", url);

  // Tentativo di apertura in nuova scheda
  let opened = false;
  try {
    console.log("[PDF-GEN] Tentativo window.open...");
    const win = window.open(url, "_blank");
    if (win && !win.closed && typeof win.closed !== "undefined") {
      opened = true;
      console.log("[PDF-GEN] Finestra popup aperta correttamente.");
    } else {
      console.log("[PDF-GEN] window.open bloccato o non valido.");
    }
  } catch (e) {
    console.warn("[PDF-GEN] Eccezione su window.open:", e);
  }

  // Fallback download se il popup è stato bloccato dal browser
  if (!opened) {
    console.log("[PDF-GEN] Avvio download fallback...");
    const filename = `Rapporto_di_Intervento_${data.id || "documento"}.pdf`;
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    console.log("[PDF-GEN] Click su link download simulato per:", filename);
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    }, 500);
  }

  // Revoca posticipata: la nuova scheda deve avere il tempo di caricare il blob
  setTimeout(() => {
    URL.revokeObjectURL(url);
    console.log("[PDF-GEN] ObjectURL revocato.");
  }, 60_000);

  console.groupEnd();
};

export default generateRapportinoPdf;
