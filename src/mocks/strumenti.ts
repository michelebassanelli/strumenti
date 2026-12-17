import dayjs from "dayjs";
import type { StrumentoAccessorio } from "../types";

const generaMockStrumenti = (): StrumentoAccessorio[] => {
  const strumenti: StrumentoAccessorio[] = [];
  const famiglie = ["Chimica", "Biologia", "Fisica", "Elettronica", "Meccanica"];
  const destinazioni = ["Laboratorio 1", "Laboratorio 2", "Esterno", "Magazzino"];
  const progetti = ["PRJ-001", "PRJ-002", "PRJ-003", "PRJ-004"];
  const clienti = [
    { cod: "C001", ragSoc: "Acme Corp" },
    { cod: "C002", ragSoc: "Globex Corporation" },
    { cod: "C003", ragSoc: "Soylent Corp" },
    { cod: "C004", ragSoc: "Initech" },
  ];
  const fornitori = [
    { cod: "F001", ragSoc: "Stark Industries" },
    { cod: "F002", ragSoc: "Wayne Enterprises" },
    { cod: "F003", ragSoc: "Cyberdyne Systems" },
  ];
  const regioni = ["Lombardia", "Lazio", "Veneto", "Piemonte", "Emilia-Romagna"];
  const contatti = ["Mario Rossi", "Giuseppe Verdi", "Anna Neri", "Marco Bianchi"];

  for (let i = 1; i <= 100; i++) {
    const isAccessorio = i > 70; // Ultimi 30 sono accessori
    const cliente = clienti[i % clienti.length];
    const fornitore = fornitori[i % fornitori.length];
    const regione = regioni[i % regioni.length];
    const contatto = contatti[i % contatti.length];

    let installatoSuStrumento = null;
    let dataCollegamento = null;
    if (isAccessorio) {
      // Assegna ad uno strumento padre a caso tra i primi 70
      installatoSuStrumento = `STR-${String((i % 70) + 1).padStart(4, "0")}`;
      dataCollegamento = `2023-06-${String((i % 25) + 1).padStart(2, "0")}`;
    }

    const documenti = [];
    const numManuali = i % 3; // 0, 1, or 2
    const numSchede = (i + 1) % 4; // 0, 1, 2, or 3
    const numFileTecnici = (i + 2) % 3; // 0, 1, or 2
    const numConfigurazioni = (i + 1) % 3; // 0, 1, or 2
    const numAltre = (i + 2) % 3; // 0, 1, or 2

    for (let d = 1; d <= numManuali; d++) {
      documenti.push({
        id: `doc-${i}-man-${d}`,
        nome: `MANU_Manuale_Utente_Part_${d}.pdf`,
        tipo: 'manuale' as const,
      });
    }
    for (let d = 1; d <= numSchede; d++) {
      documenti.push({
        id: `doc-${i}-scheda-${d}`,
        nome: `STEC_Scheda_Tecnica_Rev_${d}.pdf`,
        tipo: 'scheda_tecnica' as const,
      });
    }
    for (let d = 1; d <= numFileTecnici; d++) {
      documenti.push({
        id: `doc-${i}-ftec-${d}`,
        nome: `FTEC_Disegno_Tecnico_${d}.pdf`,
        tipo: 'file_tecnici' as const,
      });
    }
    for (let d = 1; d <= numConfigurazioni; d++) {
      documenti.push({
        id: `doc-${i}-conf-${d}`,
        nome: `CONF_Parametri_Config_${d}.json`,
        tipo: 'configurazioni' as const,
      });
    }
    for (let d = 1; d <= numAltre; d++) {
      documenti.push({
        id: `doc-${i}-altra-${d}`,
        nome: `DGEN_Certificazione_Extra_${d}.pdf`,
        tipo: 'altra_documentazione' as const,
      });
    }

    const configurazioni = [];
    const numConfig = i % 3; // 0, 1, or 2
    for (let c = 1; c <= numConfig; c++) {
      configurazioni.push({
        id: `config-${i}-${c}`,
        data: `2023-04-${String(((c * 5) % 28) + 1).padStart(2, "0")}`,
        riepilogo: `Riepilogo della configurazione di test numero ${c} per lo strumento ${i}. Questa descrizione è volutamente molto lunga per testare l'indicatore di testo troncato e il tooltip.`,
        nomeFile: [`config_setup_v${c}.txt`, `backup_config_v${c}.txt`]
      });
    }

    strumenti.push({
      id: `id-${i}`,
      codice: isAccessorio ? `ACC-${String(i).padStart(4, "0")}` : `STR-${String(i).padStart(4, "0")}`,
      codArticolo: isAccessorio ? `ART-ACC-${String(i).padStart(4, "0")}` : `ART-STR-${String(i).padStart(4, "0")}`,
      modello: `Modello-X${i % 10}`,
      descrizione: `${isAccessorio ? "Accessorio" : "Strumento"} di precisione ${i}`,
      destinazione: destinazioni[i % destinazioni.length],
      famiglia: famiglie[i % famiglie.length],
      garanziaFornitore: i % 5 === 0 ? null : `${((i % 3) + 1) * 12} Mesi`,
      garanziaEmme3: i % 4 === 0 ? null : `${((i % 2) + 1) * 12} Mesi`,
      codiceProgetto: progetti[i % progetti.length],
      tipologia: isAccessorio ? "Accessorio" : "Strumento",
      codiceFornitore: fornitore.cod,
      ragioneSocialeFornitore: fornitore.ragSoc,
      matricolaFornitore: `MF-${i * 1024}`,
      matricolaInterna: `MI-${i * 2048}`,
      installatoSuStrumento,
      dataCollegamento,
      codiceCliente: cliente.cod,
      ragioneSocialeCliente: cliente.ragSoc,
      regione,
      numeroContrattoManutenzione:
        i % 3 === 0 ? null : `CTR-MAN-${2024 + (i % 3)}-${String(i).padStart(3, "0")}`,
      durataContrattoManutenzione:
        i % 3 === 0 ? null : i % 2 === 0 ? "24 Mesi" : "12 Mesi",
      scadenzaContrattoManutenzione:
        i % 3 === 0
          ? null
          : i % 3 === 1
            ? dayjs().add((i % 12) + 1, "month").format("YYYY-MM-DD")
            : dayjs().subtract((i % 10) + 1, "month").format("YYYY-MM-DD"),
      contatto,
      venditaTerzi: i % 2 === 0,
      fornitoreOriginario: i % 2 === 0 ? `Fornitore Orig ${i}` : null,
      dismesso: i % 5 === 0,
      numeroCertificazione: `CERT-${i}`,
      dataCertificazione: "2023-01-15",
      dataScadenzaCertificazione: "2028-01-15",
      note: `Nota di test per l'elemento ${i}`,
      configurazione: `Configurazione base ${i}`,
      softwareFirmwareStrum: [
        {
          nome: "Firmware Base",
          installato: "1.0.0",
          aggiornato: "1.1.0",
          dataInstallazione: "2023-05-10",
          dataAggiornamento: "2023-06-15",
          descrizioneAggiornamento: "Bugfix minori",
          note: "-",
          tipo: "firmware",
        },
      ],
      documenti,
      configurazioni,
      interventi: [
        {
          tipologia: "installazione",
          dataIntervento: "2023-05-10",
          nomeTecnico: "Mario Rossi",
          problematica: "Installazione iniziale",
          oreTotali: 4,
          ricambi: [],
          codRapportino: `100687`,
          codProgetto: progetti[i % progetti.length],
          codProgettoInstallazione: `PRJ-INST-${String(i).padStart(4, "0")}`,
        },
        ...(i % 3 === 0
          ? [
            {
              tipologia: "assistenza" as const,
              dataIntervento: "2024-02-20",
              nomeTecnico: "Luigi Verdi",
              problematica: "Malfunzionamento sensore",
              oreTotali: 2,
              ricambi: ["Sensore X"],
              codRapportino: `RAPP-ASS-${i}`,
              codProgetto: progetti[(i + 1) % progetti.length],
              nrTicket: `TCK-2024-${1000 + i}`,
            },
          ]
          : []),
        ...(i % 4 === 0
          ? [
            {
              tipologia: "manutenzione" as const,
              dataIntervento: "2024-05-15",
              nomeTecnico: "Marco Bianchi",
              problematica: "Calibrazione periodica",
              oreTotali: 3,
              ricambi: [],
              codRapportino: `RAPP-MANUT-${i}`,
              codProgetto: progetti[(i + 2) % progetti.length],
            },
          ]
          : []),
      ],
      installazione: {
        nomeTecnico: "Mario Rossi",
        data: "2023-05-10",
        codRapportino: `RAPP-INST-${i}`,
      },
      contratti: [
        {
          dataStipula: "2021-01-01",
          tipologia: "Silver",
          dataScadenza: "2023-01-01",
          numeroInterventiTotali: 5,
          numeroInterventiFatti: 5,
          numeroInterventiDaFare: 0,
          kits: [
            {
              codice: `KIT-SILVER-${i}`,
              descrizione: `Kit Manutenzione Base ${i}`,
              articoli: [
                { codice: `ART-${i}-1`, descrizione: "Filtro aria standard", quantita: 1 },
                { codice: `ART-${i}-2`, descrizione: "Guarnizione siliconica", quantita: 2 },
              ]
            }
          ]
        },
        {
          dataStipula: "2023-01-01",
          tipologia: "Gold",
          dataScadenza: "2026-01-01",
          numeroInterventiTotali: 10,
          numeroInterventiFatti: i % 3 === 0 ? 2 : 1,
          numeroInterventiDaFare: i % 3 === 0 ? 8 : 9,
          kits: [
            {
              codice: `KIT-GOLD-${i}-A`,
              descrizione: `Kit Filtrazione Avanzata ${i}`,
              articoli: [
                { codice: `ART-${i}-3`, descrizione: "Filtro HEPA ad alta efficienza", quantita: 1 },
                { codice: `ART-${i}-4`, descrizione: "O-Ring speciale", quantita: 4 },
                { codice: `ART-${i}-5`, descrizione: "Lubrificante certificato", quantita: 1 },
              ]
            },
            {
              codice: `KIT-GOLD-${i}-B`,
              descrizione: `Kit Calibrazione Annuale ${i}`,
              articoli: [
                { codice: `ART-${i}-6`, descrizione: "Soluzione tampone pH 7.00", quantita: 2 },
                { codice: `ART-${i}-7`, descrizione: "Soluzione tampone pH 4.01", quantita: 2 },
              ]
            }
          ]
        }
      ],
    });
  }
  return strumenti;
};

export const MOCK_DB = generaMockStrumenti();
