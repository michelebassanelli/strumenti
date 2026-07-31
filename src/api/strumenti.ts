import type { StrumentoAccessorio, StrumentoFiltri, ElencoStrumenti, Interventi, Documento } from "../types";
import { MOCK_DB } from "../mocks/strumenti";
import dayjs from "dayjs";

const isMock = import.meta.env.VITE_USE_MOCK === "true";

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

    // Mapping per la lista
    return risultati.map((s) => ({
      codice: s.codice,
      modello: s.modello,
      famiglia: s.famiglia,
      descrizione: s.descrizione,
      destinazione: s.destinazione,
      cliente: s.ragioneSocialeCliente || s.codiceCliente || "",
      regione: s.regione || "",
      fornitore: s.ragioneSocialeFornitore || s.codiceFornitore,
      dataInstallazione: getLatestInterventoDate(s.interventi, "installazione") || s.installazione?.data || "",
      dataAssistenza: getLatestInterventoDate(s.interventi, "assistenza"),
      dataManutenzione: getLatestInterventoDate(s.interventi, "manutenzione"),
      installatoSuStrumento: s.installatoSuStrumento,
      dataCollegamento: s.dataCollegamento,
    }));
  } else {
    // Chiamata API reale (da implementare)
    // const response = await axios.post('/strumento/list', filtri);
    // return response.data;
    throw new Error("API reale non implementata");
  }
};

export const getStrumento = async (codiceStrumento: string): Promise<StrumentoAccessorio> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const strumento = MOCK_DB.find((s) => s.codice === codiceStrumento);
    if (!strumento) throw new Error("Strumento non trovato");
    return { ...strumento };
  } else {
    // const response = await axios.get(`/strumento/${codiceStrumento}`);
    // return response.data;
    throw new Error("API reale non implementata");
  }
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
    // await axios.post('/strumento', strumento);
    throw new Error("API reale non implementata");
  }
};

export const getDocumentContent = async (
  codStrumento: string,
  nameDocument: string
): Promise<{ content: string; contentType: string; name: string }> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    
    let foundDoc: Documento | null = null;
    const strumento = MOCK_DB.find((s) => s.codice === codStrumento);
    if (strumento) {
      const doc = strumento.documenti?.find((d) => d.id === nameDocument || d.nome === nameDocument);
      if (doc) {
        foundDoc = doc;
      }
    }
    
    const name = foundDoc ? foundDoc.nome : nameDocument;
    
    return {
      content: name,
      contentType: "text/plain",
      name: name
    };
  } else {
    // Chiamata API reale ad Arxivar (da implementare in futuro)
    // const response = await axios.get(`/arxivar/documents/${codStrumento}/${nameDocument}/download`, { responseType: 'blob' });
    // ...
    throw new Error("API reale non implementata");
  }
};

export const uploadDocument = async (codStrumento: string, file: File): Promise<string> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 600));
    console.log(`Caricamento documento per lo strumento ${codStrumento}: ${file.name}`);
    // Ritorna semplicemente il nome del file selezionato
    return file.name;
  } else {
    // Chiamata API reale (es. FormData e POST)
    // const formData = new FormData();
    // formData.append('file', file);
    // const response = await axios.post(`/arxivar/upload/${codStrumento}`, formData, {
    //   headers: { 'Content-Type': 'multipart/form-data' }
    // });
    // return response.data.fileName;
    throw new Error("API reale non implementata");
  }
};

export const deleteDocument = async (codStrumento: string, nameDocument: string): Promise<void> => {
  if (isMock) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    console.log(`File ${nameDocument} per lo strumento ${codStrumento} eliminato con successo (Mock)`);
  } else {
    // Chiamata API reale
    // await axios.delete(`/arxivar/files/${codStrumento}/${nameDocument}`);
    throw new Error("API reale non implementata");
  }
};
