# Documentazione API - Modulo Strumenti

Questa documentazione descrive le funzioni API esportate dal modulo `src/api/strumenti.ts` per la gestione di Strumenti ed Accessori.

> **Nota**: Il progetto supporta una modalità **Mock** (`VITE_USE_MOCK = true`). Di seguito vengono riportate le descrizioni delle funzioni, i relativi tipi di dati, e gli endpoint HTTP reali previsti per l'integrazione backend / ARXivar.

---

## Indice API

1. [`getStrumenti`](#1-getstrumenti)
2. [`getStrumento`](#2-getstrumento)
3. [`saveStrumento`](#3-savestrumento)
4. [`getDocumentContent`](#4-getdocumentcontent)
5. [`uploadDocument`](#5-uploaddocument)
6. [`deleteDocument`](#6-deletedocument)

---

## 1. `getStrumenti`

Recupera l'elenco sintetico degli strumenti e accessori che soddisfano i criteri di filtraggio forniti.

* **Funzione**: `getStrumenti(filtri: StrumentoFiltri)`
* **Metodo / Endpoint Reale Previsto**: `POST /strumento/list`
* **Tipo Ritorno**: `Promise<ElencoStrumenti[]>`

### Esempio Input (Oggetto `StrumentoFiltri`)

```json
{
  "cliente": "ACME",
  "destinazione": "Milano",
  "codiceStrumento": "STR-001",
  "descrizione": "Spettrofotometro",
  "famiglia": "Laboratorio",
  "codiceProgetto": "PRJ-2024",
  "isAccessorio": false,
  "matricolaInterna": "MAT-100",
  "matricolaFornitore": "FORN-999",
  "dataInstallazioneDa": "2024-01-01",
  "dataInstallazioneA": "2024-12-31",
  "dataAssistenzaDa": null,
  "dataAssistenzaA": null,
  "dataManutenzioneDa": null,
  "dataManutenzioneA": null
}
```

### Esempio Output (`ElencoStrumenti[]`)

```json
[
  {
    "codice": "STR-001",
    "modello": "Modello X200",
    "famiglia": "Laboratorio",
    "descrizione": "Spettrofotometro ad alta precisione",
    "destinazione": "Milano - Sede Centrale",
    "cliente": "ACME Corp S.r.l.",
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

Recupera la scheda di dettaglio completa di uno specifico strumento o accessorio identificato dal suo codice univoco.

* **Funzione**: `getStrumento(codiceStrumento: string)`
* **Metodo / Endpoint Reale Previsto**: `GET /strumento/{codiceStrumento}`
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
  "numeroCertificazione": "CERT-2024-01",
  "dataCertificazione": "2024-01-15",
  "dataScadenzaCertificazione": "2025-01-15",
  "note": "Strumento calibrato di recente",
  "configurazione": "Configurazione Standard",
  "softwareFirmware": [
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
      "nome": "Manuale_Uso.pdf",
      "tipo": "manuale"
    }
  ],
  "configurazioni": [],
  "interventi": [
    {
      "tipologia": "installazione",
      "dataIntervento": "2024-03-15",
      "nomeTecnico": "Mario Rossi",
      "problematica": "Installazione e collaudo",
      "oreTotali": 4,
      "ricambi": ["RIC-01"],
      "codRapportino": "RAP-2024-001",
      "codProgetto": "PRJ-2024"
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
      "numeroInterventiDaFare": 3
    }
  ]
}
```

---

## 3. `saveStrumento`

Crea un nuovo strumento/accessorio oppure aggiorna uno strumento esistente.

* **Funzione**: `saveStrumento(strumento: StrumentoAccessorio)`
* **Metodo / Endpoint Reale Previsto**: `POST /strumento`
* **Tipo Ritorno**: `Promise<void>`

### Esempio Input (Oggetto `StrumentoAccessorio`)

```json
{
  "id": "1",
  "codice": "STR-001",
  "modello": "Modello X200",
  "descrizione": "Spettrofotometro ad alta precisione",
  "destinazione": "Milano - Sede Centrale",
  "famiglia": "Laboratorio",
  "codiceProgetto": "PRJ-2024",
  "tipologia": "Strumento",
  "codiceFornitore": "F-001",
  "ragioneSocialeFornitore": "Fornitore Italia",
  "matricolaFornitore": "FORN-999",
  "matricolaInterna": "MAT-100",
  "codiceCliente": "C-100",
  "ragioneSocialeCliente": "ACME Corp S.r.l.",
  "interventi": [],
  "installazione": { "nomeTecnico": "Mario Rossi", "data": "2024-03-15", "codRapportino": "RAP-001" },
  "contratti": []
}
```

### Esempio Output (`void`)

```typescript
undefined // (HTTP 200 OK / 204 No Content)
```

---

## 4. `getDocumentContent`

Recupera le informazioni ed il contenuto di un documento allegato allo strumento.

* **Funzione**: `getDocumentContent(codStrumento: string, nameDocument: string)`
* **Metodo / Endpoint Reale Previsto**: `GET /arxivar/documents/{codStrumento}/{nameDocument}/download`
* **Tipo Ritorno**: `Promise<{ content: string; contentType: string; name: string }>`

### Esempio Input

```typescript
codStrumento = "STR-001"
nameDocument = "Manuale_Uso.pdf"
```

### Esempio Output

```json
{
  "content": "Manuale_Uso.pdf",
  "contentType": "text/plain",
  "name": "Manuale_Uso.pdf"
}
```

---

## 5. `uploadDocument`

Carica un file allegato (manuale, scheda tecnica, ecc.) associandolo al relativo strumento.

* **Funzione**: `uploadDocument(codStrumento: string, file: File)`
* **Metodo / Endpoint Reale Previsto**: `POST /arxivar/upload/{codStrumento}` (`Content-Type: multipart/form-data`)
* **Tipo Ritorno**: `Promise<string>`

### Esempio Input

```typescript
codStrumento = "STR-001"
file = File { name: "Certificato_Collaudo.pdf", size: 1048576, type: "application/pdf" }
```

### Esempio Output

```json
"Certificato_Collaudo.pdf"
```

---

## 6. `deleteDocument`

Elimina un documento allegato da uno strumento.

* **Funzione**: `deleteDocument(codStrumento: string, nameDocument: string)`
* **Metodo / Endpoint Reale Previsto**: `DELETE /arxivar/files/{codStrumento}/{nameDocument}`
* **Tipo Ritorno**: `Promise<void>`

### Esempio Input

```typescript
codStrumento = "STR-001"
nameDocument = "Manuale_Uso.pdf"
```

### Esempio Output

```typescript
undefined // (HTTP 200 OK / 204 No Content)
```
