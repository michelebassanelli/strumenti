export type StatoRapportino = "Aperto" | "Chiuso Positivamente" | "Chiuso Negativamente" | "Sospeso";
export type TipologiaRapportino = "Installazione" | "Manutenzione" | "Assistenza" | "Sopralluogo";
export type TipologiaRapportinoTecnico =
  | TipologiaRapportino
  | "Training"
  | "Formazione"
  | "Affiancamento";

export interface Cliente {
  codice: string;
  ragioneSociale: string;
  indirizzoSede: string;
  partitaIva: string;
  riferimentoCliente: string;
  numeroTelefono?: string;
  mail?: string;
}

export interface Borsa {
  codice: string;
  totale: number;
  cliente: string;
  descrizioneBorsa: string;
  assegnata: boolean;
}

export interface AnagraficaIntervento {
  cliente: Cliente;
  tipologiaIntervento: TipologiaRapportino;
  isInterno?: boolean;
  destinazioneIntervento: string;
  strumento: { codice: string; descrizione: string };
  matricolaFornitore: string | null;
  matricolaInterna: string;
  garanzia: { attiva: boolean; dataScadenza: string | null } | null;
  contrattoManutenzione: { attivo: boolean; tipologia: string; dataScadenza: string | null };
  interventi: { totale: number; fatti: number } | null;
  numeroInterventi?: number;
  codiceProgettoGamma: string;
  assistenza?: {
    nTicket: string;
    dataTicket: string | null;
    problema: string;
    attivitaDiagnostica?: string;
    esitoDiagnostica: string;
    notaProblematica?: string;
  };
  tecnico1?: string;
  tecnico2?: string;
  borse?: Borsa[];
  opzioneStampaKit?: "lista_completa" | "kit_manutenzione";
  nomiKitManutenzione?: string[];
}

export interface AttivitaSvolta {
  id: string;
  nomeTecnico: string;
  tipologiaIntervento: TipologiaRapportinoTecnico;
  isInterno: boolean;
  codiceStrumento: string;
  tecnicoInAffiancamento?: string;
  descrizioneAttivita: string;
  data: string;
  oraInizioMattina: string;
  oraFineMattina: string;
  oraInizioPomeriggio: string;
  oraFinePomeriggio: string;
  oreTotali: string;
}

export interface Ricambio {
  codice: string;
  descrizione: string;
  fonte: "Offerta" | "Borsa assegnata" | "Borsa personale" | "Generica";
  codiceBorsaAssegnata?: string;
  utilizzato: boolean;
  quantitaUsata: number;
  quantitaTotale?: number;
  note: string;
  immagine?: string;
  opzioneStampa?: "lista_completa" | "kit_manutenzione";
  inclusoNelKit?: boolean;
  nomeKit?: string;
}

export interface StrumentoAccessorio {
  id: string | null;
  docNumber: string | null;
  codice: string;
  descrizione: string;
  tipologia: "Strumento" | "Accessorio" | string;
  fornitore: string;
  modello?: string;
  matricolaFornitore: string | null;
  matricolaInterna: string;
  cliente?: string;
  sede?: string;
  numeroCertificazione?: string;
  dataCertificazione?: string;
  dataScadenzaCertificazione?: string;
  installatoSuStrumento?: string;
  note?: string;
}

export interface Training {
  nominativo: string;
  specificheTraining: string;
  formatore: string;
  stampaCertificato: boolean;
}

export interface ComunicazioniInterne {
  id: string;
  noteCliente?: string;
  responsabileCommerciale?: string;
  ufficioCommerciale?: string;
  ufficioManutenzione?: string;
  interne?: string;
}

export interface Firme {
  id: string;
  docNumber?: string;
  firmaTecnico?: string;
  firmaCliente?: string;
}

export interface RapportinoDetail {
  id: string;
  data: string;
  stato?: StatoRapportino;
  anagraficaIntervento: AnagraficaIntervento;
  attivitaTecnico: { strumenti: StrumentoAccessorio[]; attivitaSvolte: AttivitaSvolta[] };
  ricambi: Ricambio[];
  strumentiCertificati: StrumentoAccessorio[];
  infoTecniche: StrumentoAccessorio[] | null;
  training: {
    id: string;
    docNumber: string | null;
    argomenti: string | null;
    training: Training[] | null;
  };
  comunicazioniInterne: ComunicazioniInterne | null;
  firme: Firme | null;
}
