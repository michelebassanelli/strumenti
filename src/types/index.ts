export interface SoftwareFirmware {
  nome: string;
  installato: string;
  aggiornato: string;
  dataInstallazione: string;
  dataAggiornamento: string;
  descrizioneAggiornamento: string;
  note: string;
  tipo: "software" | "firmware";
}

export interface Interventi {
  tipologia: "installazione" | "assistenza" | "manutenzione" | "trasferimento";
  dataIntervento: string;
  nomeTecnico: string;
  problematica: string;
  oreTotali: number;
  ricambi: string[];
  codRapportino: string;
  codProgetto: string;
  codProgettoInstallazione?: string | null;
  nrTicket?: string;
}

export interface ArticoloKit {
  codice: string;
  descrizione: string;
  quantita: number;
}

export interface KitContratto {
  codice: string;
  descrizione?: string;
  articoli: ArticoloKit[];
}

export interface Contratto {
  dataStipula: string;
  tipologia: string;
  dataScadenza: string;
  numeroInterventiTotali: number;
  numeroInterventiFatti: number;
  numeroInterventiDaFare: number;
  kits?: KitContratto[];
}

export interface Documento {
  id: string;
  nome: string;
  tipo: "manuale" | "scheda_tecnica" | "altra_documentazione";
}

export interface Configurazione {
  id: string;
  data: string;
  riepilogo: string;
  nomeFile: string[];
}

export interface StrumentoAccessorio {
  id: string | null;
  codice: string;
  modello: string | null;
  descrizione: string;
  destinazione: string;
  famiglia: string;
  codiceProgetto: string;
  parentCodice?: string | null;
  tipologia: "Strumento" | "Accessorio";
  codiceFornitore: string;
  ragioneSocialeFornitore: string;
  matricolaFornitore: string | null;
  matricolaInterna: string;
  installatoSuStrumento?: string | null; // codice dello strumento padre
  dataCollegamento?: string | null; // data in cui l'accessorio è stato collegato (solo per accessori)
  codiceCliente?: string | null;
  ragioneSocialeCliente?: string | null;
  regione?: string | null;
  contatto?: string | null;
  numeroCertificazione?: string | null;
  dataCertificazione?: string | null;
  dataScadenzaCertificazione?: string | null;
  note?: string | null;
  configurazione?: string | null;
  softwareFirmware?: SoftwareFirmware[] | null;
  documenti?: Documento[] | null;
  configurazioni?: Configurazione[] | null;
  interventi: Interventi[];
  installazione: { nomeTecnico: string; data: string; codRapportino: string };
  contratti: Contratto[];
}

export interface ElencoStrumenti {
  codice: string;
  modello: string | null;
  famiglia: string;
  descrizione: string;
  destinazione: string;
  cliente: string;
  regione?: string | null;
  fornitore: string;
  dataInstallazione: string;
  dataAssistenza: string;
  dataManutenzione: string;
  installatoSuStrumento?: string | null;
  dataCollegamento?: string | null;
}

export interface StrumentoFiltri {
  cliente: string; // codicecliente/ragioneSocialeCliente (ricerca LIKE/OR)
  destinazione: string;
  regione?: string;
  dataInstallazioneDa: string | null;
  dataInstallazioneA: string | null;
  dataAssistenzaDa: string | null;
  dataAssistenzaA: string | null;
  dataManutenzioneDa: string | null;
  dataManutenzioneA: string | null;
  codiceStrumento: string;
  modello?: string;
  descrizione: string;
  famiglia: string;
  codiceProgetto: string;
  isAccessorio: boolean | null;
  installatoSuStrumento?: string;
  matricolaInterna?: string;
  matricolaFornitore?: string;
}
