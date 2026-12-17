import type { StrumentoAccessorio, StrumentoFiltri, ElencoStrumenti, Interventi, Documento, AttachmentDTO } from "../types";
import type { RapportinoDetail } from "../types/rapportino";
import { MOCK_DB } from "../mocks/strumenti";
import dayjs from "dayjs";
import axios from "axios";
import { CONFIG } from "../config";

const TOKEN_NAME = "token_jwt";

const isMock = CONFIG.useMock;

const apiClient = axios.create({
  baseURL: CONFIG.apiBaseUrl,
});

const isTokenExpired = (token: string): boolean => {
  if (!token) return true;
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return true;
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window.atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const payload = JSON.parse(jsonPayload);
    if (!payload.exp) return false;
    const now = Math.floor(Date.now() / 1000);
    return now >= payload.exp;
  } catch (error) {
    console.error("Errore durante la verifica della scadenza del token:", error);
    return true;
  }
};



/**
 * Recupera l'access token per ARXivarNextWebApi:
 * - Se VITE_IS_DEBUG è true: usa VITE_TOKEN
 * - Se VITE_IS_DEBUG è false: estrae access_token dal cookie ARX.AuthorizationData
 */
export const getArxivarAccessToken = (): string | null => {
  if (CONFIG.isDebug && CONFIG.debugToken) {
    return CONFIG.debugToken;
  }

  if (typeof document !== "undefined" && document.cookie) {
    const cookies = document.cookie.split(";");
    for (let i = 0; i < cookies.length; i++) {
      const cookie = cookies[i].trim();
      if (cookie.startsWith("ARX.AuthorizationData=")) {
        const cookieValue = cookie.substring("ARX.AuthorizationData=".length);
        try {
          const jsonValue = JSON.parse(decodeURIComponent(cookieValue)) as { access_token?: string };
          if (jsonValue && jsonValue.access_token) {
            return jsonValue.access_token;
          }
        } catch (error) {
          console.error("Errore nel parsing del cookie ARX.AuthorizationData:", error);
        }
      }
    }
  }

  return null;
};

// Interceptor per iniettare il token di autorizzazione in ogni richiesta
apiClient.interceptors.request.use(
  async (config) => {
    // Evitiamo di iniettare il token o fare login ricorsivi per la chiamata di login stessa
    if (config.url?.endsWith("api/login")) {
      return config;
    }

    // Se la chiamata è rivolta ad ARXivarNextWebApi, usiamo l'autenticazione specifica ARXivar
    if (config.url?.includes("ARXivarNextWebApi")) {
      const arxToken = getArxivarAccessToken();
      if (arxToken) {
        config.headers.Authorization = `Bearer ${arxToken}`;
      }
      return config;
    }

    // Altrimenti usiamo il token standard ARXServiceAPI (da localStorage / /api/login)
    let token = localStorage.getItem(TOKEN_NAME);

    // Se il token manca o è scaduto, proviamo a ottenerne uno nuovo
    if (!token || isTokenExpired(token)) {
      console.log("Token mancante o scaduto, tentativo di login...");
      token = await login();
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor per gestire errori 401 (Unauthorized) e tentare il refresh del token
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Se l'errore proviene da ARXivarNextWebApi, non tentiamo il login verso /api/login
    if (originalRequest?.url?.includes("ARXivarNextWebApi")) {
      return Promise.reject(error);
    }

    // Se riceviamo 401 e non abbiamo ancora tentato il retry per questa richiesta
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      console.log("Rilevato errore 401, tentativo di rinnovo token e retry...");

      try {
        const newToken = await login();
        if (newToken) {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          // Ripete la richiesta originale con il nuovo token
          return apiClient(originalRequest);
        }
      } catch (loginError) {
        console.error("Fallimento del login durante il retry 401:", loginError);
        // Se anche il login fallisce, propaghiamo l'errore originale
      }
    }

    return Promise.reject(error);
  }
);




export const login = async (): Promise<string> => {
  const data = {
    "userName": "CX-Uname",
    "password": "CX-Pwd",
    "azienda": "Colvarx"
  };
  const res = await apiClient.post("/api/login", data);
  console.log("LOGIN  " + res.data);
  localStorage.setItem(TOKEN_NAME, res.data.token);
  return res.data.token;
};

const getLatestInterventoDate = (interventi: Interventi[], tipologia: string): string => {
  const filtered = (interventi || []).filter(
    (i) => i.tipologia === tipologia && i.dataIntervento
  );
  if (filtered.length === 0) return "";
  filtered.sort((a, b) => b.dataIntervento.localeCompare(a.dataIntervento));
  return filtered[0].dataIntervento;
};

export const getStrumenti = async (filtri: StrumentoFiltri): Promise<ElencoStrumenti[]> => {
  if (isMock) {
    console.log('IS MOCK')
    // Simuliamo un delay di rete
    await new Promise((resolve) => setTimeout(resolve, 500));

    let risultati = [...MOCK_DB];

    if (filtri.cliente) {
      const search = filtri.cliente.toLowerCase();
      risultati = risultati.filter(
        (s) =>
          s.codiceCliente?.toLowerCase().includes(search) ||
          s.ragioneSocialeCliente?.toLowerCase().includes(search)
      );
    }
    if (filtri.destinazione) {
      risultati = risultati.filter((s) =>
        s.destinazione.toLowerCase().includes(filtri.destinazione.toLowerCase())
      );
    }
    if (filtri.regione) {
      risultati = risultati.filter((s) =>
        s.regione?.toLowerCase().includes(filtri.regione!.toLowerCase())
      );
    }
    if (filtri.codiceStrumento) {
      risultati = risultati.filter((s) =>
        s.codice.toLowerCase().includes(filtri.codiceStrumento.toLowerCase())
      );
    }
    if (filtri.modello) {
      risultati = risultati.filter((s) =>
        s.modello?.toLowerCase().includes(filtri.modello!.toLowerCase())
      );
    }
    if (filtri.descrizione) {
      risultati = risultati.filter((s) =>
        s.descrizione.toLowerCase().includes(filtri.descrizione.toLowerCase())
      );
    }
    if (filtri.famiglia) {
      risultati = risultati.filter((s) =>
        s.famiglia.toLowerCase().includes(filtri.famiglia.toLowerCase())
      );
    }
    if (filtri.codiceProgetto) {
      risultati = risultati.filter((s) =>
        s.codiceProgetto.toLowerCase().includes(filtri.codiceProgetto.toLowerCase())
      );
    }
    if (filtri.isAccessorio !== null && filtri.isAccessorio !== undefined) {
      const tipoAtteso = filtri.isAccessorio ? "Accessorio" : "Strumento";
      risultati = risultati.filter((s) => s.tipologia === tipoAtteso);
    }
    if (filtri.installatoSuStrumento) {
      risultati = risultati.filter((s) => s.installatoSuStrumento === filtri.installatoSuStrumento);
    }
    if (filtri.matricolaInterna) {
      risultati = risultati.filter((s) =>
        s.matricolaInterna?.toLowerCase().includes(filtri.matricolaInterna!.toLowerCase())
      );
    }
    if (filtri.matricolaFornitore) {
      risultati = risultati.filter((s) =>
        s.matricolaFornitore?.toLowerCase().includes(filtri.matricolaFornitore!.toLowerCase())
      );
    }

    // Filtri Interventi
    if (filtri.dataInstallazioneDa || filtri.dataInstallazioneA) {
      risultati = risultati.filter((s) => {
        const d = getLatestInterventoDate(s.interventi, "installazione") || s.installazione?.data || "";
        if (!d) return false;
        if (filtri.dataInstallazioneDa && dayjs(d).isBefore(dayjs(filtri.dataInstallazioneDa), "day")) {
          return false;
        }
        if (filtri.dataInstallazioneA && dayjs(d).isAfter(dayjs(filtri.dataInstallazioneA), "day")) {
          return false;
        }
        return true;
      });
    }

    if (filtri.dataAssistenzaDa || filtri.dataAssistenzaA) {
      risultati = risultati.filter((s) => {
        const d = getLatestInterventoDate(s.interventi, "assistenza");
        if (!d) return false;
        if (filtri.dataAssistenzaDa && dayjs(d).isBefore(dayjs(filtri.dataAssistenzaDa), "day")) {
          return false;
        }
        if (filtri.dataAssistenzaA && dayjs(d).isAfter(dayjs(filtri.dataAssistenzaA), "day")) {
          return false;
        }
        return true;
      });
    }

    if (filtri.dataManutenzioneDa || filtri.dataManutenzioneA) {
      risultati = risultati.filter((s) => {
        const d = getLatestInterventoDate(s.interventi, "manutenzione");
        if (!d) return false;
        if (filtri.dataManutenzioneDa && dayjs(d).isBefore(dayjs(filtri.dataManutenzioneDa), "day")) {
          return false;
        }
        if (filtri.dataManutenzioneA && dayjs(d).isAfter(dayjs(filtri.dataManutenzioneA), "day")) {
          return false;
        }
        return true;
      });
    }

    if (filtri.venditaTerzi !== null && filtri.venditaTerzi !== undefined) {
      risultati = risultati.filter((s) => Boolean(s.venditaTerzi) === filtri.venditaTerzi);
    }
    if (filtri.fornitoreOriginario) {
      risultati = risultati.filter((s) =>
        s.fornitoreOriginario?.toLowerCase().includes(filtri.fornitoreOriginario!.toLowerCase())
      );
    }
    if (filtri.dismesso !== null && filtri.dismesso !== undefined) {
      risultati = risultati.filter((s) => Boolean(s.dismesso) === filtri.dismesso);
    }

    // Mapping per la lista
    return risultati.map((s) => ({
      codice: s.codice,
      codArticolo: s.codArticolo || `ART-${s.codice}`,
      modello: s.modello,
      famiglia: s.famiglia,
      descrizione: s.descrizione,
      destinazione: s.destinazione,
      cliente: s.ragioneSocialeCliente || s.codiceCliente || "",
      numeroContrattoManutenzione: s.numeroContrattoManutenzione ?? null,
      durataContrattoManutenzione: s.durataContrattoManutenzione ?? null,
      scadenzaContrattoManutenzione: s.scadenzaContrattoManutenzione ?? null,
      fornitore: s.ragioneSocialeFornitore || s.codiceFornitore,
      dataInstallazione: getLatestInterventoDate(s.interventi, "installazione") || s.installazione?.data || "",
      dataAssistenza: getLatestInterventoDate(s.interventi, "assistenza"),
      dataManutenzione: getLatestInterventoDate(s.interventi, "manutenzione"),
      installatoSuStrumento: s.installatoSuStrumento,
      dataCollegamento: s.dataCollegamento,
      venditaTerzi: s.venditaTerzi,
      fornitoreOriginario: s.fornitoreOriginario,
      dismesso: s.dismesso,
    }));
  } else {
    const res = await apiClient.post<ElencoStrumenti[]>("/api/StrumentiM3/elencoStrumenti", filtri);
    let list = res.data || [];
    if (filtri.installatoSuStrumento) {
      list = list.filter(
        (s) =>
          s.installatoSuStrumento &&
          String(s.installatoSuStrumento).trim() === String(filtri.installatoSuStrumento).trim()
      );
    }
    return list;
  }
};

export const getAttachmentsByDocnumber = async (
  docnumber: string | number
): Promise<AttachmentDTO[]> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return [
      {
        id: 53,
        docnumber: typeof docnumber === "number" ? docnumber : parseInt(String(docnumber), 10) || 2093,
        revision: 0,
        filename: "",
        filepath: "",
        originalname: "MANU_DataSource1.xml",
        device: 0,
        cdlabel: "",
        comment: "",
        importdate: new Date().toISOString(),
        user: 6,
        userCompleteName: "AZ1\\ARX_Servizio",
        block: 1,
        compliantcopy: false,
        footprint: "B3-02-4C-CA-F5-26-8A-82-94-3C-B8-CF-34-CD-F2-79-68-42-50-71-32-C6-AE-D7-87-41-FB-09-C1-20-62-CD",
        checksend: false,
        aosflag: false,
        access: -1,
        saveType: 0,
        filesize: 1485,
        kind: 0,
        attachedDocnumber: undefined,
        ixCheck: false,
        attachmentRevision: 0,
        compressionMode: 2,
      },
    ];
  } else {
    const nextApiBase = (CONFIG.arxivarNextApiUrl || "").replace(/\/$/, "");
    const url = `${nextApiBase}/api/Attachments/docnumber/${docnumber}`;
    const res = await apiClient.get<AttachmentDTO[]>(url);
    return res.data || [];
  }
};

const mapPrefixToTipo = (originalname: string): Documento["tipo"] => {
  const prefix = (originalname || "").split("_")[0]?.toUpperCase();
  switch (prefix) {
    case "MANU":
      return "manuale";
    case "STEC":
      return "scheda_tecnica";
    case "FTEC":
      return "file_tecnici";
    case "CONF":
      return "configurazioni";
    case "DGEN":
    default:
      return "altra_documentazione";
  }
};

export const getStrumento = async (codiceStrumento: string): Promise<StrumentoAccessorio> => {
  let strumento: StrumentoAccessorio;

  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const found = MOCK_DB.find((s) => s.codice === codiceStrumento);
    if (!found) throw new Error("Strumento non trovato");
    strumento = { ...found };
  } else {
    const res = await apiClient.get<StrumentoAccessorio>(`/api/StrumentiM3/strumento/${codiceStrumento}`);
    const d = res.data as StrumentoAccessorio & { codiceArticolo?: string; articolo?: string; codArt?: string; isAccessorio?: boolean | null };

    let installatoSuStrumento = d.installatoSuStrumento;
    let dataCollegamento = d.dataCollegamento;

    // NOTA / WORKAROUND ANOMALIA BACKEND:
    // Nell'endpoint di dettaglio `/api/StrumentiM3/strumento/{codice}`, per alcuni accessori
    // (ad esempio codice 2098) il campo `installatoSuStrumento` viene restituito erroneamente a null,
    // mentre l'endpoint dell'elenco `/api/StrumentiM3/elencoStrumenti` contiene il valore corretto (es. "2093").
    // Se `installatoSuStrumento` risulta nullo o vuoto nel dettaglio, interroghiamo l'elenco
    // per recuperare il valore corretto associato a questo codice.
    if (!installatoSuStrumento || String(installatoSuStrumento).trim() === "" || String(installatoSuStrumento).trim() === "0") {
      try {
        const elencoRes = await apiClient.post<ElencoStrumenti[]>("/api/StrumentiM3/elencoStrumenti", {
          cliente: "",
          destinazione: "",
          dataInstallazioneDa: null,
          dataInstallazioneA: null,
          dataAssistenzaDa: null,
          dataAssistenzaA: null,
          dataManutenzioneDa: null,
          dataManutenzioneA: null,
          codiceStrumento: String(codiceStrumento),
          descrizione: "",
          famiglia: "",
          codiceProgetto: "",
          isAccessorio: null,
        });
        const match = (elencoRes.data || []).find(
          (item) => String(item.codice).trim() === String(codiceStrumento).trim()
        );
        if (match?.installatoSuStrumento) {
          installatoSuStrumento = match.installatoSuStrumento;
          if (match.dataCollegamento && !dataCollegamento) {
            dataCollegamento = match.dataCollegamento;
          }
        }
      } catch (err) {
        console.warn("Fallback su elencoStrumenti per recupero installatoSuStrumento non riuscito:", err);
      }
    }

    const isAcc =
      d.isAccessorio === true ||
      Boolean(installatoSuStrumento && String(installatoSuStrumento).trim() !== "" && String(installatoSuStrumento).trim() !== "0") ||
      (typeof d.tipologia === "string" && d.tipologia.toLowerCase() === "accessorio");

    strumento = {
      ...d,
      codice: String(d.codice),
      installatoSuStrumento: installatoSuStrumento,
      dataCollegamento: dataCollegamento,
      tipologia: isAcc ? "Accessorio" : "Strumento",
      isAccessorio: isAcc,
      codArticolo: d.codArticolo || d.codiceArticolo || d.articolo || d.codArt || "",
      garanziaFornitore: d.garanziaFornitore ?? null,
      garanziaEmme3: d.garanziaEmme3 ?? null,
      dismesso: d.dismesso !== undefined && d.dismesso !== null ? Boolean(d.dismesso) : false,
    };
  }

  // Se l'array documenti è vuoto, eseguiamo la chiamata per recuperare gli allegati per docnumber
  if (!strumento.documenti || strumento.documenti.length === 0) {
    const docnumber = strumento.id || codiceStrumento;
    if (docnumber) {
      try {
        const attachments = await getAttachmentsByDocnumber(docnumber);
        if (Array.isArray(attachments) && attachments.length > 0) {
          strumento.documenti = attachments.map((att) => {
            const originalName = att.originalname || att.filename || "documento";
            return {
              id: String(att.id),
              nome: `${originalName}_${att.id}`,
              tipo: mapPrefixToTipo(originalName),
            };
          });
        } else {
          strumento.documenti = [];
        }
      } catch (error) {
        console.error("Errore nel recupero degli allegati per docnumber:", error);
        strumento.documenti = [];
      }
    }
  }

  return strumento;
};

export const saveStrumento = async (strumento: StrumentoAccessorio): Promise<void> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 500));
    const index = MOCK_DB.findIndex((s) => s.codice === strumento.codice);
    if (index !== -1) {
      MOCK_DB[index] = { ...strumento };
    } else {
      MOCK_DB.push({ ...strumento });
    }
    console.log("Dati inviati all'API (Mock):", JSON.stringify(strumento, null, 2));
  } else {
    await apiClient.post("/api/StrumentiM3/strumento", strumento);
  }
};

export const decodeBase64 = (data: unknown): Blob | string => {
  let base64String: string;

  if (typeof data === "string") {
    base64String = data.trim().replace(/^"|"$/g, "");
  } else if (typeof data === "object" && data !== null) {
    if ("content" in data && typeof (data as { content: unknown }).content === "string") {
      base64String = (data as { content: string }).content.trim().replace(/^"|"$/g, "");
    } else if ("data" in data && typeof (data as { data: unknown }).data === "string") {
      base64String = (data as { data: string }).data.trim().replace(/^"|"$/g, "");
    } else if ("file" in data && typeof (data as { file: unknown }).file === "string") {
      base64String = (data as { file: string }).file.trim().replace(/^"|"$/g, "");
    } else {
      return JSON.stringify(data);
    }
  } else {
    return String(data);
  }

  // Rimuove l'eventuale prefisso data URL (es. "data:application/pdf;base64,")
  if (base64String.includes(",")) {
    base64String = base64String.split(",")[1];
  }

  try {
    const binaryString = window.atob(base64String);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Proviamo a decodificare come testo UTF-8
    try {
      const decoder = new TextDecoder("utf-8", { fatal: true });
      return decoder.decode(bytes);
    } catch {
      // Se non è testo UTF-8 valido (es. file binario / PDF), restituiamo il Blob
      return new Blob([bytes], { type: "application/octet-stream" });
    }
  } catch (error) {
    console.error("Errore durante la decodifica Base64:", error);
    return base64String;
  }
};

export const getProfileAttachment = async (
  id: number | string,
  forView: boolean = true
): Promise<Blob> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return new Blob([`Contenuto fittizio per l'allegato ID ${id}`], { type: "text/plain" });
  } else {
    const nextApiBase = (CONFIG.arxivarNextApiUrl || "").replace(/\/$/, "");
    const url = `${nextApiBase}/api/documents/profileAttachment/${id}?forView=${forView}`;
    const res = await apiClient.get<Blob>(url, {
      responseType: "blob",
    });
    return res.data;
  }
};

/*
export const getAttachmentById = async (id: number | string): Promise<AttachmentDTO> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return {
      id: typeof id === "string" ? parseInt(id, 10) || 1001 : id,
      docnumber: 5001,
      revision: 1,
      filename: `allegato_${id}.zip`,
      filepath: `/attachments/allegato_${id}.zip`,
      originalname: `allegato_${id}.pdf`,
      device: 0,
      cdlabel: "",
      comment: `Allegato ID ${id}`,
      importdate: new Date().toISOString(),
      user: 1,
      userCompleteName: "Admin User",
      block: 0,
      compliantcopy: false,
      footprint: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      checksend: false,
      aosflag: false,
      access: 4,
      saveType: 0,
      filesize: 102400,
      kind: 1,
      attachedDocnumber: 5001,
      ixCheck: false,
      attachmentRevision: 1,
      compressionMode: 0,
    };
  } else {
    const nextApiBase = (CONFIG.arxivarNextApiUrl || "").replace(/\/$/, "");
    const url = `${nextApiBase}/api/Attachments/${id}`;
    const res = await apiClient.get<AttachmentDTO>(url);
    return res.data;
  }
};
*/

export const getAttachmentByName = async (
  codStrumento: string,
  nomeDoc: string
): Promise<Blob | string> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return `Contenuto documento: ${nomeDoc}`;
  } else {
    const res = await apiClient.get(
      `/api/StrumentiM3/arxivar/documents/${codStrumento}/${nomeDoc}/download`
    );
    return decodeBase64(res.data);
  }
};

export const getDocumentContent = async (
  codStrumento: string,
  nameDocument: string,
  documentId?: string | number
): Promise<Blob | string> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 400));

    let foundDoc: Documento | null = null;
    const strumento = MOCK_DB.find((s) => s.codice === codStrumento);
    if (strumento) {
      const doc = strumento.documenti?.find(
        (d) => d.id === String(documentId) || d.id === nameDocument || d.nome === nameDocument
      );
      if (doc) {
        foundDoc = doc;
      }
    }

    const name = foundDoc ? foundDoc.nome : nameDocument;
    return `Contenuto documento: ${name}`;
  } else {
    return await getAttachmentByName(codStrumento, nameDocument);
  }
};

export const uploadDocument = async (codStrumento: string, file: File): Promise<string> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    console.log(`Caricamento documento per lo strumento ${codStrumento}: ${file.name}`);
    // Ritorna semplicemente il nome del file selezionato
    return file.name;
  } else {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post<{ fileName: string }>(
      `/api/StrumentiM3/arxivar/upload/${codStrumento}`,
      formData,
      {
        headers: { 'Content-Type': 'multipart/form-data' }
      }
    );
    return response.data?.fileName || file.name;
  }
};

export const deleteDocument = async (codStrumento: string, nameDocument: string): Promise<void> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    console.log(`File ${nameDocument} per lo strumento ${codStrumento} eliminato con successo (Mock)`);
  } else {
    await apiClient.delete(`/api/StrumentiM3/arxivar/files/${codStrumento}/${nameDocument}`);
  }
};

export const getRapportinoDetail = async (codRapportino: string): Promise<RapportinoDetail> => {
  console.log('IS MOCK', isMock);
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return {
      id: codRapportino,
      data: dayjs().format("YYYY-MM-DD"),
      stato: "Chiuso Positivamente",
      anagraficaIntervento: {
        cliente: {
          codice: "CLI-001",
          ragioneSociale: "Cliente di Prova S.p.A.",
          indirizzoSede: "Via Roma 100, Milano",
          partitaIva: "IT01234567890",
          riferimentoCliente: "Mario Rossi",
          numeroTelefono: "02 1234567",
          mail: "info@clienteprova.it",
        },
        tipologiaIntervento: "Installazione",
        destinazioneIntervento: "Stabilimento Principale",
        strumento: { codice: "STR-001", descrizione: "Strumento di Collaudo" },
        matricolaFornitore: "MAT-FORN-123",
        matricolaInterna: "MAT-INT-456",
        garanzia: { attiva: true, dataScadenza: "2027-12-31" },
        contrattoManutenzione: { attivo: true, tipologia: "Full Service", dataScadenza: "2027-12-31" },
        interventi: { totale: 5, fatti: 1 },
        numeroInterventi: 4,
        codiceProgettoGamma: "PRJ-INST-001",
        assistenza: {
          nTicket: "TK-1001",
          dataTicket: "2026-05-01",
          problema: "Installazione e collaudo iniziali",
          attivitaDiagnostica: "Verifica componenti e montaggio",
          esitoDiagnostica: "Installazione completata con successo",
        },
      },
      attivitaTecnico: {
        strumenti: [],
        attivitaSvolte: [
          {
            id: "att-1",
            nomeTecnico: "Mario Rossi",
            tipologiaIntervento: "Installazione",
            isInterno: true,
            codiceStrumento: "STR-001",
            descrizioneAttivita: "Installazione apparecchiatura e test di funzionamento",
            data: dayjs().format("YYYY-MM-DD"),
            oraInizioMattina: "08:30",
            oraFineMattina: "12:30",
            oraInizioPomeriggio: "13:30",
            oraFinePomeriggio: "17:30",
            oreTotali: "8",
          },
        ],
      },
      ricambi: [],
      strumentiCertificati: [],
      infoTecniche: [],
      training: {
        id: "tr-1",
        docNumber: null,
        argomenti: "Istruzioni d'uso e manutenzione ordinaria",
        training: [
          {
            nominativo: "Giuseppe Verdi",
            specificheTraining: "Corso base operatore",
            formatore: "Mario Rossi",
            stampaCertificato: true,
          },
        ],
      },
      comunicazioniInterne: {
        id: "com-1",
        noteCliente: "Installazione avvenuta regolarmente.",
      },
      firme: {
        id: "firm-1",
        firmaTecnico: "",
        firmaCliente: "",
      },
    };
  } else {
    const res = await apiClient.get(`/api/Rapportino/rapportino/${codRapportino}`);
    return res.data;
  }
};
