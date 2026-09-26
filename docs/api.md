# Documentazione API - Modulo Strumenti

Questa documentazione descrive le funzioni API esportate dal modulo `src/api/strumenti.ts` per la gestione di Strumenti ed Accessori, l'integrazione con ARXivar Next Web API per i documenti/allegati e l'integrazione con i Rapportini di Intervento.

> **Configurazione e Modalità Mock / Reale**:
> L'applicazione gestisce l'ambiente tramite il file `src/config.ts`, leggendo le seguenti variabili da `.env.local` / `.env.production`:
> * `VITE_USE_MOCK` (boolean, default: `true`): Se impostata a `false`, l'applicazione invia le richieste HTTP reali ai server backend anziché utilizzare i dati mock locali (`MOCK_DB`).
> * `VITE_API_URL` (string): L'URL di base del servizio backend principale (es. `https://documentale.emme3-srl.it/ARXServiceAPI/`).
> * `VITE_ARXIVAR_NEXT_API_URL` (string, opzionale): L'URL di base per le API ARXivar Next Web API (default: converte automaticamente `ARXServiceAPI` in `ARXivarNextWebApi`, es. `https://documentale.emme3-srl.it/ARXivarNextWebApi`).
> * `VITE_IS_DEBUG` (boolean, default: `false`):
>   * Se `true` (sviluppo locale fuori dal portale ARXivar): per le chiamate verso ARXivar Next Web API viene utilizzato l'header `Authorization: Bearer <VITE_TOKEN>`.
>   * Se `false` (produzione / integrato in ARXivar Next): il token di accesso viene estratto automaticamente dal cookie di sessione `ARX.AuthorizationData` (proprietà `access_token`).
> * `VITE_TOKEN` (string): Token di autenticazione per ARXivar Next Web API utilizzato in modalità debug locale.
> 
> Per le chiamate standard ad `ARXServiceAPI`, l'istanza Axios `apiClient` gestisce l'autenticazione JWT tramite chiamata a `/api/login` (salvando il token in `localStorage`).

---

## Indice API

1. [`getStrumenti`](#1-getstrumenti)
2. [`getStrumento`](#2-getstrumento)
3. [`saveStrumento`](#3-savestrumento)
4. [`getDocumentContent`](#4-getdocumentcontent)
5. [`getProfileAttachment`](#5-getprofileattachment)
6. [`getAttachmentsByDocnumber`](#6-getattachmentsbydocnumber)
7. [`getAttachmentByName`](#7-getattachmentbyname) (sostituisce `getAttachmentById`)
8. [`uploadDocument`](#8-uploaddocument)
9. [`deleteDocument`](#9-deletedocument)
10. [`getRapportinoDetail`](#10-getrapportinodetail)
11. [`login`](#11-login)
12. [`getArxivarAccessToken`](#12-getarxivaraccesstoken)
13. [Composizione nel Dettaglio dei JSON in Input e Output](#composizione-nel-dettaglio-dei-json-in-input-e-output)

---

## 1. `getStrumenti`

Recupera l'elenco sintetico degli strumenti e accessori che soddisfano i criteri di filtraggio forniti.

* **Funzione**: `getStrumenti(filtri: StrumentoFiltri)`
* **Metodo / Endpoint Reale**: `POST /api/StrumentiM3/elencoStrumenti`
* **Tipo Ritorno**: `Promise<ElencoStrumenti[]>`

### Esempio Input (`StrumentoFiltri`)

```json
{
  "cliente": "ACME",
  "destinazione": "Milano",
  "regione": "Lombardia",
  "dataInstallazioneDa": "2024-01-01",
  "dataInstallazioneA": "2024-12-31",
  "dataAssistenzaDa": null,
  "dataAssistenzaA": null,
  "dataManutenzioneDa": null,
  "dataManutenzioneA": null,
  "codiceStrumento": "STR-001",
  "modello": "Modello X200",
  "descrizione": "Spettrofotometro",
  "famiglia": "Laboratorio",
  "codiceProgetto": "PRJ-2024",
  "isAccessorio": false,
  "installatoSuStrumento": null,
  "matricolaInterna": "MAT-100",
  "matricolaFornitore": "FORN-999"
}
```

### Esempio Output (`ElencoStrumenti[]`)

```json
[
  {
    "codice": "STR-001",
    "codArticolo": "ART-001",
    "modello": "Modello X200",
    "famiglia": "Laboratorio",
    "descrizione": "Spettrofotometro ad alta precisione",
    "destinazione": "Milano - Sede Centrale",
    "cliente": "ACME Corp S.r.l.",
    "regione": "Lombardia",
    "fornitore": "Fornitore Italia",
    "dataInstallazione": "2024-03-15",
    "dataAssistenza": "2024-06-10",
    "dataManutenzione": "2024-05-01",
    "installatoSuStrumento": null,
    "dataCollegamento": null
  }
]
```

---

## 2. `getStrumento`

Recupera la scheda di dettaglio completa di uno specifico strumento o accessorio identificato dal suo codice univoco. Se l'array `documenti` è vuoto o assente, viene eseguita la chiamata di fallback a `/ARXivarNextWebApi/api/Attachments/docnumber/{docnumber}` per popolare la lista allegati (ricavando `id`, `nome` nel formato `originalName_id` e `tipo` in base al prefisso del nome file `MANU`, `STEC`, `FTEC`, `CONF`, `DGEN`).

* **Funzione**: `getStrumento(codiceStrumento: string)`
* **Metodi / Endpoint Reali**:
  1. `GET /api/StrumentiM3/strumento/{codiceStrumento}`
  2. `GET /ARXivarNextWebApi/api/Attachments/docnumber/{docnumber}` (se `documenti` è vuoto)
* **Tipo Ritorno**: `Promise<StrumentoAccessorio>`

### Esempio Input (Parametro stringa)

```typescript
"STR-001"
```

### Esempio Output (`StrumentoAccessorio`)

```json
{
  "id": "1",
  "codice": "STR-001",
  "modello": "Modello X200",
  "descrizione": "Spettrofotometro ad alta precisione",
  "destinazione": "Milano - Sede Centrale",
  "famiglia": "Laboratorio",
  "codiceProgetto": "PRJ-2024",
  "parentCodice": null,
  "tipologia": "Strumento",
  "codiceFornitore": "F-001",
  "ragioneSocialeFornitore": "Fornitore Italia",
  "matricolaFornitore": "FORN-999",
  "matricolaInterna": "MAT-100",
  "installatoSuStrumento": null,
  "dataCollegamento": null,
  "codiceCliente": "C-100",
  "ragioneSocialeCliente": "ACME Corp S.r.l.",
  "regione": "Lombardia",
  "contatto": "Mario Rossi",
  "numeroCertificazione": "CERT-2024-01",
  "dataCertificazione": "2024-01-15",
  "dataScadenzaCertificazione": "2025-01-15",
  "note": "Strumento calibrato di recente",
  "configurazione": "Configurazione Standard",
  "softwareFirmwareStrum": [
    {
      "nome": "Firmware Core",
      "installato": "v1.2.0",
      "aggiornato": "v1.3.0",
      "dataInstallazione": "2024-01-10",
      "dataAggiornamento": "2024-04-12",
      "descrizioneAggiornamento": "Fix stabilità e calibrazione",
      "note": "Aggiornato sul campo",
      "tipo": "firmware"
    }
  ],
  "documenti": [
    {
      "id": "doc-001",
      "nome": "MANU_Manuale_Uso.pdf",
      "tipo": "manuale"
    },
    {
      "id": "doc-002",
      "nome": "FTEC_SchedaTecnica.pdf",
      "tipo": "file_tecnici"
    }
  ],
  "configurazioni": [
    {
      "id": "CONF-001",
      "data": "2024-02-15",
      "riepilogo": "Calibrazione filtri e taratura",
      "nomeFile": ["CONF_calibrazione_v1.json"]
    }
  ],
  "interventi": [
    {
      "tipologia": "installazione",
      "dataIntervento": "2024-03-15",
      "nomeTecnico": "Mario Rossi",
      "problematica": "Installazione e collaudo",
      "oreTotali": 4,
      "ricambi": ["RIC-01"],
      "codRapportino": "RAP-2024-001",
      "codProgetto": "PRJ-2024",
      "codProgettoInstallazione": "PRJ-INST-0001",
      "nrTicket": null
    }
  ],
  "installazione": {
    "nomeTecnico": "Mario Rossi",
    "data": "2024-03-15",
    "codRapportino": "RAP-2024-001"
  },
  "contratti": [
    {
      "dataStipula": "2024-01-01",
      "tipologia": "Manutenzione Annuale",
      "dataScadenza": "2025-01-01",
      "numeroInterventiTotali": 4,
      "numeroInterventiFatti": 1,
      "numeroInterventiDaFare": 3,
      "kits": []
    }
  ]
}
```

---

## 3. `saveStrumento`

Crea un nuovo strumento/accessorio oppure aggiorna uno strumento esistente.

* **Funzione**: `saveStrumento(strumento: StrumentoAccessorio)`
* **Metodo / Endpoint Reale**: `POST /api/StrumentiM3/strumento`
* **Tipo Ritorno**: `Promise<void>`

### Esempio Input (`StrumentoAccessorio`)

Stessa struttura visualizzata in [`getStrumento`](#2-getstrumento).

### Esempio Output (`void`)

```typescript
undefined // (HTTP 200 OK / 204 No Content)
```

---

## 4. `getDocumentContent`

Recupera il file allegato allo strumento. Se l'`id` dell'allegato è noto (fornito come parametro `documentId` o ricavabile dal nome file `nome_id`), viene invocato direttamente l'endpoint `/ARXivarNextWebApi/api/documents/profileAttachment/{attachmentId}?forView=true`. Se l'`id` non è noto, viene effettuata preventivamente la chiamata di download a `/api/StrumentiM3/arxivar/documents/{codStrumento}/{nameDocument}/download` per decodificare il payload base64 ed estrarne l'`id`.

* **Funzione**: `getDocumentContent(codStrumento: string, nameDocument: string, documentId?: string | number)`
* **Metodi / Endpoint Reali**:
  1. `GET /ARXivarNextWebApi/api/documents/profileAttachment/{id}?forView=true` (chiamata diretta se `id` è noto)
  2. `GET /api/StrumentiM3/arxivar/documents/{codStrumento}/{nameDocument}/download` (solo come fallback se `id` non è noto)
* **Tipo Ritorno**: `Promise<Blob | string>`

### Esempio Input

```typescript
codStrumento = "STR-001"
nameDocument = "MANU_Manuale_Uso.pdf_53"
documentId = "53"
```

### Esempio Output (`string` o `Blob`)

```typescript
"Contenuto del documento o stream binario (Blob)"
```

---

## 5. `getProfileAttachment`

Scarica lo stream binario/file di un allegato di profilo da ARXivar Next Web API.

* **Funzione**: `getProfileAttachment(id: number | string, forView?: boolean)`
* **Metodo / Endpoint Reale**: `GET /ARXivarNextWebApi/api/documents/profileAttachment/{id}?forView={forView}`
* **Tipo Ritorno**: `Promise<Blob>`

### Esempio Input

```typescript
id = 53
forView = true
```

### Esempio Output (`Blob`)

```typescript
Blob { size: 1485, type: "application/octet-stream" }
```

---

## 6. `getAttachmentsByDocnumber`

Recupera l'elenco di tutti gli allegati associati ad uno specifico profilo documentale (`docnumber`) tramite ARXivar Next Web API.

* **Funzione**: `getAttachmentsByDocnumber(docnumber: string | number)`
* **Metodo / Endpoint Reale**: `GET /ARXivarNextWebApi/api/Attachments/docnumber/{docnumber}`
* **Tipo Ritorno**: `Promise<AttachmentDTO[]>`

### Esempio Input

```typescript
docnumber = 2093
```

### Esempio Output (`AttachmentDTO[]`)

```json
[
  {
    "id": 53,
    "docnumber": 2093,
    "revision": 0,
    "filename": "",
    "filepath": "",
    "originalname": "MANU_DataSource1.xml",
    "device": 0,
    "cdlabel": "",
    "comment": "",
    "importdate": "2026-08-25T09:31:11.37+02:00",
    "user": 6,
    "userCompleteName": "AZ1\\ARX_Servizio",
    "block": 1,
    "compliantcopy": false,
    "footprint": "B3-02-4C-CA-F5-26-8A-82-94-3C-B8-CF-34-CD-F2-79-68-42-50-71-32-C6-AE-D7-87-41-FB-09-C1-20-62-CD",
    "checksend": false,
    "aosflag": false,
    "access": -1,
    "saveType": 0,
    "filesize": 1485,
    "kind": 0,
    "attachedDocnumber": null,
    "ixCheck": false,
    "attachmentRevision": 0,
    "compressionMode": 2
  }
]
```

---

## 7. `getAttachmentByName`

Scarica il contenuto di uno specifico allegato/documento tramite ARXServiceAPI decodificando l'output codificato in Base64 (sostituisce `getAttachmentById` che è stato commentato).

* **Funzione**: `getAttachmentByName(codStrumento: string, nomeDoc: string)`
* **Metodo / Endpoint Reale**: `GET /api/StrumentiM3/arxivar/documents/{codStrumento}/{nomeDoc}/download`
* **Tipo Ritorno**: `Promise<Blob | string>`

### Esempio Input

```typescript
codStrumento = "STR-001"
nomeDoc = "MANU_Manuale_Uso.pdf_53"
```

### Esempio Output (`Blob | string`)

```typescript
"Contenuto del documento decodificato da Base64 o stream Blob"
```

---

## 8. `uploadDocument`

Carica un file allegato (manuale, scheda tecnica, file tecnico, configurazione, ecc.) associandolo al relativo strumento. Il nome del file viene memorizzato includendo il prefisso del tipo di documento (`MANU_`, `STEC_`, `FTEC_`, `CONF_`, `DGEN_`).

* **Funzione**: `uploadDocument(codStrumento: string, file: File)`
* **Metodo / Endpoint Reale**: `POST /api/StrumentiM3/arxivar/upload/{codStrumento}` (`Content-Type: multipart/form-data`)
* **Tipo Ritorno**: `Promise<string>`

### Esempio Input

```typescript
codStrumento = "STR-001"
file = File { name: "FTEC_SchedaTecnica.pdf", size: 1048576, type: "application/pdf" }
```

### Esempio Output

```json
"FTEC_SchedaTecnica.pdf"
```

---

## 9. `deleteDocument`

Elimina un documento allegato da uno strumento.

* **Funzione**: `deleteDocument(codStrumento: string, nameDocument: string)`
* **Metodo / Endpoint Reale**: `DELETE /api/StrumentiM3/arxivar/files/{codStrumento}/{nameDocument}`
* **Tipo Ritorno**: `Promise<void>`

### Esempio Input

```typescript
codStrumento = "STR-001"
nameDocument = "MANU_Manuale_Uso.pdf"
```

### Esempio Output

```typescript
undefined // (HTTP 200 OK / 204 No Content)
```

---

## 10. `getRapportinoDetail`

Recupera il JSON di dettaglio completo del rapportino identificato da `codRapportino` per la generazione e stampa del documento PDF.

* **Funzione**: `getRapportinoDetail(codRapportino: string)`
* **Metodo / Endpoint Reale**: `GET /api/Rapportino/rapportino/{codRapportino}`
* **Tipo Ritorno**: `Promise<RapportinoDetail>`

### Esempio Input

```typescript
codRapportino = "100687"
```

### Esempio Output (`RapportinoDetail`)

```json
{
  "id": "100687",
  "data": "2026-05-10",
  "stato": "Chiuso Positivamente",
  "anagraficaIntervento": {
    "cliente": {
      "codice": "CLI-001",
      "ragioneSociale": "Cliente di Prova S.p.A.",
      "indirizzoSede": "Via Roma 100, Milano",
      "partitaIva": "IT01234567890",
      "riferimentoCliente": "Mario Rossi",
      "numeroTelefono": "02 1234567",
      "mail": "info@clienteprova.it"
    },
    "tipologiaIntervento": "Installazione",
    "destinazioneIntervento": "Stabilimento Principale",
    "strumento": {
      "codice": "STR-001",
      "descrizione": "Strumento di Collaudo"
    },
    "matricolaFornitore": "MAT-FORN-123",
    "matricolaInterna": "MAT-INT-456",
    "garanzia": {
      "attiva": true,
      "dataScadenza": "2027-12-31"
    },
    "contrattoManutenzione": {
      "attivo": true,
      "tipologia": "Full Service",
      "dataScadenza": "2027-12-31"
    },
    "interventi": {
      "totale": 5,
      "fatti": 1
    },
    "numeroInterventi": 4,
    "codiceProgettoGamma": "PRJ-INST-001",
    "assistenza": {
      "nTicket": "TK-1001",
      "dataTicket": "2026-05-01",
      "problema": "Installazione e collaudo iniziali",
      "attivitaDiagnostica": "Verifica componenti e montaggio",
      "esitoDiagnostica": "Installazione completata con successo"
    }
  },
  "attivitaTecnico": {
    "strumenti": [],
    "attivitaSvolte": [
      {
        "id": "att-1",
        "nomeTecnico": "Mario Rossi",
        "tipologiaIntervento": "Installazione",
        "isInterno": true,
        "codiceStrumento": "STR-001",
        "descrizioneAttivita": "Installazione apparecchiatura e test di funzionamento",
        "data": "2026-05-10",
        "oraInizioMattina": "08:30",
        "oraFineMattina": "12:30",
        "oraInizioPomeriggio": "13:30",
        "oraFinePomeriggio": "17:30",
        "oreTotali": "8"
      }
    ]
  },
  "ricambi": [],
  "strumentiCertificati": [],
  "infoTecniche": [],
  "training": {
    "id": "tr-1",
    "docNumber": null,
    "argomenti": "Istruzioni d'uso e manutenzione ordinaria",
    "training": [
      {
        "nominativo": "Giuseppe Verdi",
        "specificheTraining": "Corso base operatore",
        "formatore": "Mario Rossi",
        "stampaCertificato": true
      }
    ]
  },
  "comunicazioniInterne": {
    "id": "com-1",
    "noteCliente": "Installazione avvenuta regolarmente."
  },
  "firme": {
    "id": "firm-1",
    "firmaTecnico": "",
    "firmaCliente": ""
  }
}
```

---

## 11. `login`

Esegue l'autenticazione utente contro il server ARXServiceAPI e salva il token JWT restituito in `localStorage` sotto la chiave `token_jwt`.

* **Funzione**: `login()`
* **Metodo / Endpoint Reale**: `POST /api/login`
* **Tipo Ritorno**: `Promise<string>`

### Esempio Input (Body JSON)

```json
{
  "userName": "CX-Uname",
  "password": "CX-Pwd",
  "azienda": "Colvarx"
}
```

### Esempio Output (Token JWT)

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## 12. `getArxivarAccessToken`

Funzione helper che recupera l'access token da usare nell'header `Authorization: Bearer <token>` per tutte le chiamate ad **ARXivarNextWebApi**:
- In modalità debug (`VITE_IS_DEBUG=true`): ritorna `VITE_TOKEN`.
- In produzione (`VITE_IS_DEBUG=false`): effettua il parsing del cookie `ARX.AuthorizationData` ed estrae la proprietà `access_token`.

* **Funzione**: `getArxivarAccessToken()`
* **Tipo Ritorno**: `string | null`

---

## Composizione nel Dettaglio dei JSON in Input e Output

In questa sezione viene dettagliata la struttura completa di ciascuna entità JSON utilizzata nelle API del modulo.

### 1. `StrumentoFiltri` (Input di `getStrumenti`)

| Campo | Tipo | Obbligatorio | Descrizione |
|---|---|---|---|
| `cliente` | `string` | Sì | Stringa di ricerca per Codice Cliente o Ragione Sociale Cliente (ricerca parziale/LIKE). |
| `destinazione` | `string` | Sì | Destinazione / sede dello strumento. |
| `regione` | `string \| null` | No | Filtro per regione geografica. |
| `dataInstallazioneDa` | `string \| null` | No | Data inizio filtro interventi installazione (`YYYY-MM-DD`). |
| `dataInstallazioneA` | `string \| null` | No | Data fine filtro interventi installazione (`YYYY-MM-DD`). |
| `dataAssistenzaDa` | `string \| null` | No | Data inizio filtro interventi assistenza (`YYYY-MM-DD`). |
| `dataAssistenzaA` | `string \| null` | No | Data fine filtro interventi assistenza (`YYYY-MM-DD`). |
| `dataManutenzioneDa` | `string \| null` | No | Data inizio filtro interventi manutenzione (`YYYY-MM-DD`). |
| `dataManutenzioneA` | `string \| null` | No | Data fine filtro interventi manutenzione (`YYYY-MM-DD`). |
| `codiceStrumento` | `string` | Sì | Codice univoco dello strumento. |
| `modello` | `string` | No | Modello dello strumento. |
| `descrizione` | `string` | Sì | Descrizione dello strumento. |
| `famiglia` | `string` | Sì | Categoria / Famiglia dello strumento. |
| `codiceProgetto` | `string` | Sì | Codice progetto associato. |
| `isAccessorio` | `boolean \| null` | No | Se `true` filtra solo gli accessori, se `false` solo gli strumenti principali, se `null` tutti. |
| `installatoSuStrumento`| `string` | No | Codice dello strumento padre (se accessorio). |
| `matricolaInterna` | `string` | No | Matricola interna dello strumento. |
| `matricolaFornitore` | `string` | No | Matricola fornitore dello strumento. |

---

### 2. `ElencoStrumenti` (Output di `getStrumenti`)

| Campo | Tipo | Descrizione |
|---|---|---|
| `codice` | `string` | Identificativo univoco dello strumento. |
| `codArticolo` | `string` | Codice articolo dello strumento. |
| `modello` | `string \| null` | Modello dello strumento. |
| `famiglia` | `string` | Famiglia/categoria di appartenenza. |
| `descrizione` | `string` | Descrizione estesa. |
| `destinazione` | `string` | Sede / Destinazione dell'impianto. |
| `cliente` | `string` | Ragione sociale o codice cliente. |
| `regione` | `string \| null` | Regione della sede. |
| `fornitore` | `string` | Fornitore / Costruttore. |
| `dataInstallazione` | `string` | Data dell'ultimo intervento di installazione (`YYYY-MM-DD`). |
| `dataAssistenza` | `string` | Data dell'ultimo intervento di assistenza (`YYYY-MM-DD`). |
| `dataManutenzione` | `string` | Data dell'ultimo intervento di manutenzione (`YYYY-MM-DD`). |
| `installatoSuStrumento` | `string \| null` | Codice dello strumento su cui è installato (se trattasi di accessorio). |
| `dataCollegamento` | `string \| null` | Data di associazione dell'accessorio allo strumento padre. |

---

### 3. `StrumentoAccessorio` (Input/Output di `getStrumento` e `saveStrumento`)

| Campo | Tipo | Obbligatorio | Descrizione |
|---|---|---|---|
| `id` | `string \| null` | No | ID interno record ARXivar/DB. |
| `codice` | `string` | Sì | Codice univoco dello strumento. |
| `modello` | `string \| null` | No | Modello commerciale. |
| `descrizione` | `string` | Sì | Descrizione estesa. |
| `destinazione` | `string` | Sì | Destinazione / Impianto del cliente. |
| `famiglia` | `string` | Sì | Famiglia di apparecchiatura. |
| `codiceProgetto` | `string` | Sì | Codice Progetto Gamma / interno. |
| `parentCodice` | `string \| null` | No | Codice dello strumento padre (opzionale). |
| `tipologia` | `"Strumento" \| "Accessorio"` | Sì | Tipologia dell'entità. |
| `codiceFornitore` | `string` | Sì | Codice fornitore. |
| `ragioneSocialeFornitore` | `string` | Sì | Ragione Sociale Fornitore. |
| `matricolaFornitore` | `string \| null` | No | Matricola fornita dal produttore. |
| `matricolaInterna` | `string` | Sì | Matricola assegnata internamente. |
| `installatoSuStrumento`| `string \| null` | No | Codice dello strumento su cui è collegato l'accessorio. |
| `dataCollegamento` | `string \| null` | No | Data di associazione dell'accessorio. |
| `codiceCliente` | `string \| null` | No | Codice cliente proprietario. |
| `ragioneSocialeCliente`| `string \| null` | No | Ragione Sociale cliente. |
| `regione` | `string \| null` | No | Regione cliente. |
| `contatto` | `string \| null` | No | Persona di riferimento/contatto. |
| `numeroCertificazione`| `string \| null` | No | Numero del certificato di taratura/collaudo. |
| `dataCertificazione` | `string \| null` | No | Data di rilascio del certificato (`YYYY-MM-DD`). |
| `dataScadenzaCertificazione` | `string \| null` | No | Data di scadenza del certificato (`YYYY-MM-DD`). |
| `note` | `string \| null` | No | Note generiche sullo strumento. |
| `configurazione` | `string \| null` | No | Note/descrizione della configurazione. |
| `softwareFirmwareStrum` | `SoftwareFirmware[] \| null` | No | Elenco software e firmware installati/aggiornati. |
| `documenti` | `Documento[] \| null` | No | Documenti allegati allo strumento. |
| `configurazioni` | `Configurazione[] \| null` | No | Storico configurazioni dello strumento con i file legati. |
| `interventi` | `Interventi[]` | Sì | Storico interventi effettuati sullo strumento. |
| `installazione` | `object` | Sì | Oggetto `{ nomeTecnico: string; data: string; codRapportino: string }` per i dati sintetici di installazione. |
| `contratti` | `Contratto[]` | Sì | Storico dei contratti di manutenzione associati. |

---

### 4. Strutture Interne di `StrumentoAccessorio`

#### A. `Documento`

| Campo | Tipo | Valori Ammessi / Descrizione |
|---|---|---|
| `id` | `string` | ID o Nome file del documento. |
| `nome` | `string` | Nome file completo (incluso prefisso tipologia). |
| `tipo` | `string` | Enum: `"manuale"`, `"scheda_tecnica"`, `"file_tecnici"`, `"configurazioni"`, `"altra_documentazione"`. |

**Prefissi Automatici Gestiti nei Documenti**:
* `"manuale"` ➔ `MANU_`
* `"scheda_tecnica"` ➔ `STEC_`
* `"file_tecnici"` ➔ `FTEC_`
* `"configurazioni"` ➔ `CONF_`
* `"altra_documentazione"` ➔ `DGEN_`

#### B. `Configurazione`

| Campo | Tipo | Descrizione |
|---|---|---|
| `id` | `string` | ID univoco della configurazione. |
| `data` | `string` | Data della configurazione (`YYYY-MM-DD`). |
| `riepilogo` | `string` | Descrizione sintetico-tecnica delle modifiche di configurazione. |
| `nomeFile` | `string[]` | Elenco dei nomi file di configurazione allegati (es. `CONF_nomefile.json`). |

#### C. `Interventi`

| Campo | Tipo | Descrizione |
|---|---|---|
| `tipologia` | `string` | Enum: `"installazione"`, `"assistenza"`, `"manutenzione"`, `"trasferimento"`. |
| `dataIntervento` | `string` | Data dell'intervento (`YYYY-MM-DD`). |
| `nomeTecnico` | `string` | Nominativo del tecnico che ha eseguito l'intervento. |
| `problematica` | `string` | Descrizione del problema o attività svolta. |
| `oreTotali` | `number` | Durata totale dell'intervento in ore. |
| `ricambi` | `string[]` | Lista di codici ricambi impiegati. |
| `codRapportino` | `string` | Codice univoco del rapportino di intervento (consente la stampa del PDF). |
| `codProgetto` | `string` | Codice progetto di riferimento. |
| `codProgettoInstallazione` | `string \| null` | Codice progetto specifico di installazione. |
| `nrTicket` | `string \| null` | Numero di ticket di assistenza correlato (ove applicabile). |

#### D. `SoftwareFirmware`

| Campo | Tipo | Descrizione |
|---|---|---|
| `nome` | `string` | Nome del componente software/firmware. |
| `installato` | `string` | Versione attualmente installata. |
| `aggiornato` | `string` | Nuova versione a cui è stato aggiornato. |
| `dataInstallazione` | `string` | Data di prima installazione (`YYYY-MM-DD`). |
| `dataAggiornamento` | `string` | Data dell'ultimo aggiornamento (`YYYY-MM-DD`). |
| `descrizioneAggiornamento` | `string` | Note sulla release / changelog. |
| `note` | `string` | Note operative. |
| `tipo` | `"software" \| "firmware"` | Tipologia di pacchetto. |

#### E. `Contratto`

| Campo | Tipo | Descrizione |
|---|---|---|
| `dataStipula` | `string` | Data di inizio del contratto (`YYYY-MM-DD`). |
| `tipologia` | `string` | Descrizione della tipologia (es. "Manutenzione Preventiva", "Full Service"). |
| `dataScadenza` | `string` | Data di fine validità (`YYYY-MM-DD`). |
| `numeroInterventiTotali` | `number` | Numero totale di interventi previsti dal contratto. |
| `numeroInterventiFatti` | `number` | Numero di interventi già eseguiti. |
| `numeroInterventiDaFare` | `number` | Numero di interventi rimanenti. |
| `kits` | `KitContratto[] \| null` | Elenco di kit ricambi associati al contratto. |

---

### 5. `RapportinoDetail` (Output di `getRapportinoDetail`)

Dettaglio completo di un rapportino restituito per la visualizzazione e la generazione del documento PDF.

| Campo | Tipo | Descrizione |
|---|---|---|
| `id` | `string` | Codice univoco del rapportino (es. `"100687"`). |
| `data` | `string` | Data di compilazione/intervento (`YYYY-MM-DD`). |
| `stato` | `string \| null` | Stato del rapportino: `"Aperto"`, `"Chiuso Positivamente"`, `"Chiuso Negativamente"`, `"Sospeso"`. |
| `anagraficaIntervento` | `AnagraficaIntervento` | Dati anagrafici, cliente, garanzia, contratto e ticket del rapportino. |
| `attivitaTecnico` | `object` | Oggetto contenente `{ strumenti: StrumentoAccessorio[], attivitaSvolte: AttivitaSvolta[] }`. |
| `ricambi` | `Ricambio[]` | Elenco dei ricambi e materiali consumati. |
| `strumentiCertificati` | `StrumentoAccessorio[]` | Elenco degli strumenti campione utilizzati dal tecnico per le tarature. |
| `infoTecniche` | `StrumentoAccessorio[] \| null` | Elenco degli strumenti oggetto dell'intervento. |
| `training` | `object` | Dettagli sulle sessioni di formazione/training erogate al cliente. |
| `comunicazioniInterne` | `ComunicazioniInterne \| null` | Note per cliente, commerciale e manutenzione. |
| `firme` | `Firme \| null` | Contiene le immagini in formato Base64 delle firme del tecnico e del cliente. |

#### Componenti di `AnagraficaIntervento`

* **`cliente`**: `{ codice: string; ragioneSociale: string; indirizzoSede: string; partitaIva: string; riferimentoCliente: string; numeroTelefono?: string; mail?: string }`
* **`tipologiaIntervento`**: `"Installazione"` | `"Manutenzione"` | `"Assistenza"`
* **`garanzia`**: `{ attiva: boolean; dataScadenza: string | null }`
* **`contrattoManutenzione`**: `{ attivo: boolean; tipologia: string; dataScadenza: string | null }`
* **`interventi`**: `{ totale: number; fatti: number }`
* **`assistenza`**: `{ nTicket: string; dataTicket: string | null; problema: string; attivitaDiagnostica?: string; esitoDiagnostica: string; notaProblematica?: string }`

#### Struct `AttivitaSvolta`

| Campo | Tipo | Descrizione |
|---|---|---|
| `id` | `string` | Identificativo attività. |
| `nomeTecnico` | `string` | Nome del tecnico operatore. |
| `tipologiaIntervento` | `string` | Tipologia (`"Installazione"`, `"Manutenzione"`, `"Assistenza"`, `"Training"`, `"Formazione"`, `"Affiancamento"`). |
| `isInterno` | `boolean` | `true` se eseguito in sede Emme3, `false` se presso cliente. |
| `codiceStrumento` | `string` | Codice dello strumento oggetto dell'attività. |
| `descrizioneAttivita` | `string` | Note/dettaglio dell'operazione. |
| `data` | `string` | Data dell'attività (`YYYY-MM-DD`). |
| `oraInizioMattina` | `string` | Ora inizio mattina (`HH:mm`). |
| `oraFineMattina` | `string` | Ora fine mattina (`HH:mm`). |
| `oraInizioPomeriggio` | `string` | Ora inizio pomeriggio (`HH:mm`). |
| `oraFinePomeriggio` | `string` | Ora fine pomeriggio (`HH:mm`). |
| `oreTotali` | `string` | Ore totali rendicontate (es. `"8"` o `"3.5"`). |

---

### 6. `AttachmentDTO` (Output di `getAttachmentsByDocnumber` e `getAttachmentById`)

Struttura descrittiva di un allegato documentale restituita dalle API di ARXivar Next Web API.

| Campo | Tipo | Descrizione |
|---|---|---|
| `id` | `number \| undefined` | Identificativo univoco dell'allegato. |
| `docnumber` | `number \| undefined` | Identificativo del profilo documentale padre. |
| `revision` | `number \| undefined` | Numero di revisione dell'allegato. |
| `filename` | `string \| undefined` | Nome del file compresso/zip memorizzato nel sistema. |
| `filepath` | `string \| undefined` | Percorso del file compresso nel filesystem/storage. |
| `originalname` | `string \| undefined` | Nome originale del file (es. `"MANU_Manuale_Uso.pdf"`). |
| `device` | `number \| undefined` | Dispositivo di memorizzazione (0: Hard Disk, 1: CD). |
| `cdlabel` | `string \| undefined` | Etichetta del supporto ottico / volume. |
| `comment` | `string \| undefined` | Descrizione / commento dell'allegato. |
| `importdate` | `string \| undefined` | Data di creazione/importazione (`ISO 8601`). |
| `user` | `number \| undefined` | Identificativo dell'autore. |
| `userCompleteName` | `string \| undefined` | Nome completo dell'autore/servizio. |
| `block` | `number \| undefined` | Stato di blocco (0: Nessuno, 1: Attivo, 2: Marcato). |
| `compliantcopy` | `boolean \| undefined` | Flag copia conforme per visualizzazione web. |
| `footprint` | `string \| undefined` | Hash / impronta crittografica del file. |
| `checksend` | `boolean \| undefined` | Flag invio file in caso di spedizione email. |
| `aosflag` | `boolean \| undefined` | Modalità sostituzione profilo documentale. |
| `access` | `number \| undefined` | Livello di accesso (0: Negato, 1: Sola Lettura, 2: Modifica, 4: Controllo Completo, -1: Nessuno). |
| `saveType` | `number \| undefined` | Tipo di salvataggio (0: File System, 1: Database). |
| `filesize` | `number \| undefined` | Dimensione del file in byte. |
| `kind` | `number \| undefined` | Tipologia (0: Allegato Esterno, 1: Allegato Interno). |
| `attachedDocnumber` | `number \| undefined` | Identificativo documento se allegato interno. |
| `ixCheck` | `boolean \| undefined` | Flag per inoltro a servizio IX. |
| `attachmentRevision` | `number \| undefined` | Revisione specifica dell'allegato. |
| `compressionMode` | `number \| undefined` | Modalità compressione (0: Nessuna, 1: Chilkat91, 2: Chilkat95, 3: Chilkat95 + AES256). |

