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
  tipo: "manuale" | "scheda_tecnica" | "file_tecnici" | "configurazioni" | "altra_documentazione";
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
  codArticolo?: string | null;
  modello: string | null;
  descrizione: string;
  destinazione: string;
  famiglia: string;
  garanziaFornitore: string | null;
  garanziaEmme3: string | null;
  codiceProgetto: string;
  parentCodice?: string | null;
  tipologia: "Strumento" | "Accessorio";
  isAccessorio?: boolean | null;
  codiceFornitore: string;
  ragioneSocialeFornitore: string;
  matricolaFornitore: string | null;
  matricolaInterna: string;
  installatoSuStrumento?: string | null; // codice dello strumento padre
  dataCollegamento?: string | null; // data in cui l'accessorio è stato collegato (solo per accessori)
  codiceCliente?: string | null;
  ragioneSocialeCliente?: string | null;
  regione?: string | null;
  numeroContrattoManutenzione?: string | null;
  durataContrattoManutenzione?: string | null;
  scadenzaContrattoManutenzione?: string | null;
  contatto?: string | null;
  numeroCertificazione?: string | null;
  dataCertificazione?: string | null;
  dataScadenzaCertificazione?: string | null;
  note?: string | null;
  configurazione?: string | null;
  softwareFirmwareStrum?: SoftwareFirmware[] | null;
  documenti?: Documento[] | null;
  configurazioni?: Configurazione[] | null;
  interventi: Interventi[];
  installazione: { nomeTecnico: string; data: string; codRapportino: string };
  contratti: Contratto[];
  venditaTerzi: boolean | null;
  fornitoreOriginario: string | null;
  dismesso?: boolean | null;
}

export interface ElencoStrumenti {
  codice: string;
  codArticolo: string;
  modello: string | null;
  famiglia: string;
  descrizione: string;
  destinazione: string;
  cliente: string;
  numeroContrattoManutenzione?: string | null;
  durataContrattoManutenzione?: string | null;
  scadenzaContrattoManutenzione?: string | null;
  fornitore: string;
  dataInstallazione: string;
  dataAssistenza: string;
  dataManutenzione: string;
  installatoSuStrumento?: string | null;
  dataCollegamento?: string | null;
  isAccessorio?: boolean | null;
  tipologia?: "Strumento" | "Accessorio" | string;
  venditaTerzi?: boolean | null;
  fornitoreOriginario?: string | null;
  dismesso?: boolean | null;
}

export interface StrumentoFiltri {
  cliente: string; // codicecliente/ragioneSocialeCliente (ricerca LIKE/OR)
  destinazione: string;
  regione?: string;
  venditaTerzi?: boolean | null;
  fornitoreOriginario?: string;
  dismesso?: boolean | null;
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

export interface AttachmentDTO {
  id?: number;
  docnumber?: number;
  revision?: number;
  filename?: string;
  filepath?: string;
  originalname?: string;
  device?: number; // 0: Hd 1: Cd
  cdlabel?: string;
  comment?: string;
  importdate?: string;
  user?: number;
  userCompleteName?: string;
  block?: number; // 0: None 1: Active 2: Marked
  compliantcopy?: boolean;
  footprint?: string;
  checksend?: boolean;
  aosflag?: boolean;
  access?: number; // 0: Access_Denied 1: Read_Only 2: Edit 4: Full_Trust -1: None
  saveType?: number; // 0: File_System 1: Database
  filesize?: number;
  kind?: number; // 0: ExternalAttachement 1: InternalAttachement
  attachedDocnumber?: number;
  ixCheck?: boolean;
  attachmentRevision?: number;
  compressionMode?: number; // 0: None 1: CompressChilkat91 2: CompressChilkat95 3: CompressChilkat95AndCryptoAes256
}
