import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import type { RapportinoDetail, AttivitaSvolta, TipologiaRapportino } from "../types/rapportino";
import { getRicambiToPrint } from "./printUtils";
import { formatDate } from "../utils/dateUtils";
import logoEmme3 from "../assets/emme3_logo.png";

const BLUE = "#1F4E79";

/* ===================== */
/* Dati aziendali fissi  */
/* ===================== */

const SEDE_LEGALE_OPERATIVA = [
  "EMME 3 S.r.l.",
  "Via Bergamo, 8",
  "20045 Lainate (MI)",
  "P.IVA 05102470159",
  "Tel. +39 02 93466541",
  "Email info@emme3-srl.it",
  "PEC emme3@pec-mail.it",
  "www.emme3-srl.it"
];

/* ===================== */
/* Helpers               */
/* ===================== */

/** Converte una data in formato italiano DD/MM/YYYY */
const formatDateIt = (dateStr: string | null | undefined): string => {
  const iso = formatDate(dateStr);
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return iso;
  return `${match[3]}/${match[2]}/${match[1]}`;
};

/** Formatta le ore totali come HH:MM (es. "7.5" -> "07:30", "05:30" invariato) */
const formatDurata = (oreTotali: string): string => {
  if (!oreTotali) return "";
  if (oreTotali.includes(":")) return oreTotali;
  const n = parseFloat(oreTotali.replace(",", "."));
  if (isNaN(n)) return oreTotali;
  const h = Math.floor(n);
  const m = Math.round((n - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

/**
 * Risolve la data del rapporto con fallback multipli:
 * 1. Campo `data` o varianti (`dataRapportino`, `dataDocumento`, `dataIntervento`)
 * 2. Data dalla prima attività svolta con data compilata
 * 3. Data dal ticket di assistenza
 * 4. Data odierna come fallback per non lasciare mai vuoto il campo
 */
const getDocDate = (data: RapportinoDetail): string => {
  const d = data as unknown as Record<string, unknown>;
  const explicit =
    (typeof d.data === "string" && d.data) ||
    (typeof d.dataRapportino === "string" && d.dataRapportino) ||
    (typeof d.dataDocumento === "string" && d.dataDocumento) ||
    (typeof d.dataIntervento === "string" && d.dataIntervento) ||
    (typeof (data.anagraficaIntervento as unknown as Record<string, unknown>)?.data === "string" && (data.anagraficaIntervento as unknown as Record<string, unknown>).data as string) ||
    (typeof (data.anagraficaIntervento as unknown as Record<string, unknown>)?.dataRapportino === "string" && (data.anagraficaIntervento as unknown as Record<string, unknown>).dataRapportino as string) ||
    (typeof (data.anagraficaIntervento as unknown as Record<string, unknown>)?.dataIntervento === "string" && (data.anagraficaIntervento as unknown as Record<string, unknown>).dataIntervento as string);

  if (explicit && explicit.trim()) {
    return formatDateIt(explicit);
  }

  const attivita = data.attivitaTecnico?.attivitaSvolte || [];
  const withDate = attivita.find((a) => a.data && a.data.trim());
  if (withDate) {
    return formatDateIt(withDate.data);
  }

  const dataTicket = data.anagraficaIntervento?.assistenza?.dataTicket;
  if (dataTicket && dataTicket.trim()) {
    return formatDateIt(dataTicket);
  }

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const TIPOLOGIA_LABEL: Record<TipologiaRapportino, string> = {
  Installazione: "Installazione/Collaudo",
  Manutenzione: "Manutenzione",
  Assistenza: "Assistenza",
  Sopralluogo: "Sopralluogo",
};

const STATO_LABEL: Record<string, string> = {
  "Aperto": "APERTO",
  "Chiuso Positivamente": "CONCLUSO POSITIVAMENTE",
  "Chiuso Negativamente": "CONCLUSO NEGATIVAMENTE",
  "Sospeso": "SOSPESO"
};

interface AttivitaGroup {
  tecnici: string[];
  data: string;
  descrizione: string;
  durata: string;
  fasce: string[];
}

/**
 * Raggruppa le attività con stessa data e descrizione (es. due tecnici
 * che hanno lavorato insieme) in un'unica riga, come nel rapporto cartaceo.
 */
const groupAttivita = (attivita: AttivitaSvolta[]): AttivitaGroup[] => {
  const map = new Map<string, AttivitaGroup>();
  const groups: AttivitaGroup[] = [];
  for (const a of attivita || []) {
    const key = `${a.data}|${a.descrizioneAttivita}`;
    let g = map.get(key);
    if (!g) {
      const fasce: string[] = [];
      if (a.oraInizioMattina || a.oraFineMattina) {
        fasce.push(`Mattina: ${a.oraInizioMattina || "--:--"} - ${a.oraFineMattina || "--:--"}`);
      }
      if (a.oraInizioPomeriggio || a.oraFinePomeriggio) {
        fasce.push(`Pomeriggio: ${a.oraInizioPomeriggio || "--:--"} - ${a.oraFinePomeriggio || "--:--"}`);
      }
      g = { tecnici: [], data: a.data, descrizione: a.descrizioneAttivita, durata: formatDurata(a.oreTotali), fasce };
      map.set(key, g);
      groups.push(g);
    }
    if (a.nomeTecnico && !g.tecnici.includes(a.nomeTecnico)) g.tecnici.push(a.nomeTecnico);
  }
  return groups;
};

const matricolaText = (matricolaFornitore: string | null, matricolaInterna: string): string => {
  const parts = [matricolaFornitore, matricolaInterna].filter(Boolean);
  return parts.join(" - ");
};

/* ===================== */
/* Stili                 */
/* ===================== */

const styles = StyleSheet.create({
  page: {
    paddingTop: 74,
    paddingBottom: 40,
    paddingHorizontal: 42,
    fontSize: 8,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  /* Header */
  header: {
    position: "absolute",
    top: 16,
    left: 42,
    right: 42,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  logo: { width: 140, height: 35, objectFit: "contain" },
  companyCol: { width: 120 },
  companyTitle: { fontSize: 5.5, fontFamily: "Helvetica-Bold", marginBottom: 1 },
  companyText: { fontSize: 5, color: "#333", lineHeight: 1.35 },
  /* Titolo */
  title: { fontSize: 13, fontFamily: "Helvetica-Bold", color: BLUE, marginBottom: 6 },
  /* Sezioni */
  sectionTitle: { fontSize: 11, fontFamily: "Helvetica-Bold", color: BLUE, marginTop: 14, marginBottom: 3 },
  /* Tabelle */
  thRow: { flexDirection: "row", paddingTop: 3, paddingBottom: 3 },
  th: { fontFamily: "Helvetica-Bold", color: BLUE },
  tr: { flexDirection: "row", paddingTop: 3, paddingBottom: 3 },
  /* Info intervento */
  infoHeader: { paddingTop: 3, paddingBottom: 3 },
  infoLabelCol: { width: 150, paddingRight: 8 },
  infoValueCol: { flex: 1 },
  bold: { fontFamily: "Helvetica-Bold" },
  /* Sottosezioni Osservazioni */
  miniTitle: { fontSize: 7, fontFamily: "Helvetica-Bold", color: BLUE, marginTop: 8, marginBottom: 2 },
  /* Firme */
  firmeRow: { flexDirection: "row", marginTop: 14, alignItems: "flex-start" },
  firmaCol: { flex: 1 },
  firmaLabel: { fontSize: 8, fontFamily: "Helvetica-Bold", color: BLUE, marginBottom: 4 },
  firmaImg: { width: 180, height: 60, objectFit: "contain" },
  /* Footer */
  footer: {
    position: "absolute",
    bottom: 20,
    left: 42,
    right: 42,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 6,
    fontFamily: "Helvetica-Bold",
    color: "#333",
  },
});

const Rule = ({ color = "#7f7f7f", thickness = 1, top = 0, bottom = 0 }: { color?: string; thickness?: number; top?: number; bottom?: number }) => (
  <View style={{ height: thickness, backgroundColor: color, marginTop: top, marginBottom: bottom }} />
);

const RowSep = () => <Rule color="#c9c9c9" thickness={0.5} />;

/* ===================== */
/* Documento             */
/* ===================== */

export interface RapportinoPdfProps {
  data: RapportinoDetail;
}

const deduplicateAttivita = (attivita: AttivitaSvolta[]): AttivitaSvolta[] => {
  const seen = new Set<string>();
  const result: AttivitaSvolta[] = [];
  for (const a of attivita || []) {
    const key = [
      (a.nomeTecnico || "").trim().toLowerCase(),
      (a.data || "").trim(),
      (a.descrizioneAttivita || "").trim().toLowerCase(),
      (a.tipologiaIntervento || "").trim(),
      (a.oraInizioMattina || "").trim(),
      (a.oraFineMattina || "").trim(),
      (a.oraInizioPomeriggio || "").trim(),
      (a.oraFinePomeriggio || "").trim(),
      (a.oreTotali || "").trim(),
      (a.codiceStrumento || "").trim(),
      (a.tecnicoInAffiancamento || "").trim().toLowerCase(),
    ].join("|");

    if (!seen.has(key)) {
      seen.add(key);
      result.push(a);
    }
  }
  return result;
};

export const RapportinoPdfDocument = ({ data }: RapportinoPdfProps) => {
  const ana = data.anagraficaIntervento;
  const cliente = ana.cliente;
  const filteredAttivita = (data.attivitaTecnico?.attivitaSvolte || []).filter(a => a.tipologiaIntervento !== "Affiancamento");
  const attivita = groupAttivita(deduplicateAttivita(filteredAttivita));
  const ricambi = getRicambiToPrint(data);
  const firme = data.firme;
  const meFatti = ana.interventi?.fatti;
  const residuo = ana.numeroInterventi;
  const meFattiText = meFatti !== undefined && meFatti !== null ? String(meFatti) : "";
  const residuoText = residuo !== undefined && residuo !== null ? String(residuo) : "";

  const contratto = ana.contrattoManutenzione?.attivo
    ? [ana.contrattoManutenzione.tipologia, ana.contrattoManutenzione.dataScadenza ? `scadenza ${formatDateIt(ana.contrattoManutenzione.dataScadenza)}` : ""].filter(Boolean).join(" - ")
    : "";
  const garanzia = ana.garanzia?.attiva
    ? ["Attiva", ana.garanzia.dataScadenza ? `scadenza ${formatDateIt(ana.garanzia.dataScadenza)}` : ""].filter(Boolean).join(" - ")
    : "";

  const noteLines: string[] = [];
  const noteCliente = data.comunicazioniInterne?.noteCliente?.trim();
  if (noteCliente) noteLines.push(noteCliente);

  const stato = data.stato ? (STATO_LABEL[data.stato] || data.stato.toUpperCase()) : "";
  const hasTraining = Boolean((data.training?.argomenti && data.training.argomenti.trim()) || (data.training?.training && data.training.training.length > 0));

  const docDate = getDocDate(data);
  const footerDocInfo = [
    data.id ? `Rapporto n. ${data.id}` : "",
    docDate ? `del ${docDate}` : "",
  ].filter(Boolean).join(" ");

  console.log("[PDF-GEN] RapportinoPdfDocument rendering JSX...", {
    attivitaGroupedCount: attivita.length,
    ricambiToPrintCount: ricambi.length,
    strumentiCertificatiCount: data.strumentiCertificati?.length ?? 0,
    hasTraining,
    noteLinesCount: noteLines.length,
  });

  return (
    <Document title={`Rapporto di Intervento ${data.id}`} author="EMME 3 S.r.l.">
      <Page size="A4" style={styles.page}>
        {/* Intestazione */}
        <View style={styles.header} fixed>
          <Image src={logoEmme3} style={styles.logo} />
          <View style={styles.companyCol}>
            <Text style={styles.companyTitle}>Sede Legale e Operativa</Text>
            {SEDE_LEGALE_OPERATIVA.map((line, i) => <Text key={i} style={styles.companyText}>{line}</Text>)}
          </View>
        </View>

        {/* Titolo */}
        <Text style={styles.title}>
          Rapporto di Intervento {data.id}{docDate ? ` del ${docDate}` : ""}
        </Text>
        <Rule bottom={12} />

        {/* Informazioni intervento */}
        <Rule color="#999" thickness={0.5} />
        <View style={styles.infoHeader}>
          <Text style={styles.th}>Informazioni intervento</Text>
        </View>
        <Rule color="#999" thickness={0.5} />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Cliente</Text></View>
          <View style={styles.infoValueCol}>
            <Text style={styles.bold}>{cliente.ragioneSociale}</Text>
            <Text>{cliente.indirizzoSede}</Text>
            {cliente.riferimentoCliente ? <Text style={{ marginTop: 5 }}>{cliente.riferimentoCliente}</Text> : null}
          </View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Tipo di intervento</Text></View>
          <View style={styles.infoValueCol}><Text>{TIPOLOGIA_LABEL[ana.tipologiaIntervento] || ana.tipologiaIntervento}</Text></View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Ticket</Text></View>
          <View style={styles.infoValueCol}><Text>{ana.assistenza?.nTicket || ""}</Text></View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Contratto</Text></View>
          <View style={styles.infoValueCol}><Text>{contratto}</Text></View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Garanzia</Text></View>
          <View style={styles.infoValueCol}><Text>{garanzia}</Text></View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Interventi Fatti</Text></View>
          <View style={styles.infoValueCol}><Text>{meFattiText}</Text></View>
        </View>
        <RowSep />
        <View style={styles.tr}>
          <View style={styles.infoLabelCol}><Text>Residuo Interventi</Text></View>
          <View style={styles.infoValueCol}><Text>{residuoText}</Text></View>
        </View>
        <RowSep />

        {/* Difetto riscontrato */}
        <Text style={styles.sectionTitle}>Difetto riscontrato</Text>
        <Rule bottom={5} />
        <View style={styles.tr}>
          <Text>{ana.assistenza?.problema || "Nessun difetto riscontrato"}</Text>
        </View>
        <RowSep />

        {/* Strumenti Certificati */}
        <Text style={styles.sectionTitle} minPresenceAhead={25}>Strumenti Certificati</Text>
        <Rule bottom={5} />
        <Rule color="#999" thickness={0.5} />
        <View style={styles.thRow} wrap={false}>
          <Text style={[styles.th, { flex: 2 }]}>Strumento</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>Costruttore</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>Modello</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>Matricola</Text>
          <Text style={[styles.th, { flex: 1.3 }]}>Data Cert.</Text>
          <Text style={[styles.th, { flex: 1.5 }]}>N. Certificaz.</Text>
        </View>
        <Rule color="#999" thickness={0.5} />
        {(data.strumentiCertificati || []).map((s, i) => (
          <View key={i} wrap={false}>
            <View style={styles.tr}>
              <Text style={{ flex: 2, paddingRight: 4 }}>{s.descrizione}</Text>
              <Text style={{ flex: 1.5, paddingRight: 4 }}>{s.fornitore}</Text>
              <Text style={{ flex: 1.5, paddingRight: 4 }}>{s.modello || ""}</Text>
              <Text style={{ flex: 1.5, paddingRight: 4 }}>{matricolaText(s.matricolaFornitore, s.matricolaInterna)}</Text>
              <Text style={{ flex: 1.3, paddingRight: 4 }}>{formatDateIt(s.dataCertificazione)}</Text>
              <Text style={{ flex: 1.5 }}>{s.numeroCertificazione || ""}</Text>
            </View>
            <RowSep />
          </View>
        ))}

        {/* Attività eseguite */}
        <Text style={styles.sectionTitle} minPresenceAhead={25}>Attività eseguite</Text>
        <Rule bottom={5} />
        <Rule color="#999" thickness={0.5} />
        <View style={styles.thRow} wrap={false}>
          <Text style={[styles.th, { flex: 1.5 }]}>Tecnico</Text>
          <Text style={[styles.th, { flex: 0.9 }]}>Data</Text>
          <Text style={[styles.th, { flex: 3.5 }]}>Attività eseguita</Text>
          <Text style={[styles.th, { flex: 0.7 }]}>Durata</Text>
          <Text style={[styles.th, { flex: 1.9 }]}>Inizio - Fine</Text>
        </View>
        <Rule color="#999" thickness={0.5} />
        {attivita.map((a, i) => (
          <View key={i} wrap={false}>
            <View style={styles.tr}>
              <View style={{ flex: 1.5, paddingRight: 4 }}>
                {a.tecnici.map((t, j) => <Text key={j}>{t.toUpperCase()}</Text>)}
              </View>
              <Text style={{ flex: 0.9, paddingRight: 4 }}>{formatDateIt(a.data)}</Text>
              <Text style={{ flex: 3.5, paddingRight: 6 }}>{a.descrizione ? a.descrizione.toUpperCase() : ""}</Text>
              <Text style={{ flex: 0.7 }}>{a.durata}</Text>
              <View style={{ flex: 1.9 }}>
                {a.fasce.map((f, j) => <Text key={j}>{f}</Text>)}
              </View>
            </View>
            <RowSep />
          </View>
        ))}

        {/* Ricambi e servizi */}
        <Text style={styles.sectionTitle} minPresenceAhead={25}>Ricambi e consumabili</Text>
        <Rule bottom={5} />
        {ricambi.length > 0 && (
          <>
            <Rule color="#999" thickness={0.5} />
            <View style={styles.thRow} wrap={false}>
              <Text style={[styles.th, { flex: 1.5 }]}>Codice</Text>
              <Text style={[styles.th, { flex: 5 }]}>Descrizione</Text>
              <Text style={[styles.th, { flex: 0.8, textAlign: "right" }]}>Q.tà</Text>
            </View>
            <Rule color="#999" thickness={0.5} />
            {ricambi.map((r, i) => (
              <View key={i} wrap={false}>
                <View style={styles.tr}>
                  <Text style={{ flex: 1.5, paddingRight: 4 }}>{r.codice}</Text>
                  <Text style={{ flex: 5, paddingRight: 4 }}>{r.descrizione}</Text>
                  <Text style={{ flex: 0.8, textAlign: "right" }}>{r.quantitaUsata}</Text>
                </View>
                <RowSep />
              </View>
            ))}
          </>
        )}

        {/* Training */}
        {hasTraining && (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.sectionTitle} minPresenceAhead={25}>Partecipazione al Training</Text>
            <Rule bottom={5} />

            {data.training?.argomenti && data.training.argomenti.trim() ? (
              <View>
                <Text style={[styles.miniTitle, { marginTop: 2 }]}>Riepilogo argomenti trattati</Text>
                <Rule color="#999" thickness={0.5} bottom={3} />
                <Text style={{ marginBottom: 6 }}>{data.training.argomenti.trim()}</Text>
              </View>
            ) : null}

            {data.training?.training && data.training.training.length > 0 ? (
              <View style={{ marginTop: 4 }}>
                <Text style={styles.miniTitle}>Elenco Partecipanti</Text>
                <Rule color="#999" thickness={0.5} />
                <View style={styles.thRow} wrap={false}>
                  <Text style={[styles.th, { flex: 2 }]}>Nominativo</Text>
                  <Text style={[styles.th, { flex: 3.5 }]}>Specifiche Training</Text>
                  <Text style={[styles.th, { flex: 2 }]}>Formatore</Text>
                  <Text style={[styles.th, { flex: 1, textAlign: "center" }]}>Certificato</Text>
                </View>
                <Rule color="#999" thickness={0.5} />
                {data.training.training.map((t, i) => (
                  <View key={i} wrap={false}>
                    <View style={styles.tr}>
                      <Text style={{ flex: 2, paddingRight: 4 }}>{t.nominativo || "-"}</Text>
                      <Text style={{ flex: 3.5, paddingRight: 4 }}>{t.specificheTraining || "-"}</Text>
                      <Text style={{ flex: 2, paddingRight: 4 }}>{t.formatore || "-"}</Text>
                      <Text style={{ flex: 1, textAlign: "center" }}>{t.stampaCertificato ? "SÌ" : "NO"}</Text>
                    </View>
                    <RowSep />
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}

        {/* Osservazioni */}
        <View style={{ marginTop: 20 }}>
          <Text style={[styles.sectionTitle, { marginTop: 0 }]} minPresenceAhead={25}>Osservazioni</Text>
          <Rule bottom={5} />

          <Text style={[styles.miniTitle, { marginTop: 2 }]}>Note</Text>
          <Rule color="#999" thickness={0.5} bottom={3} />
          {noteLines.map((line, i) => <Text key={i}>{line}</Text>)}

          {stato ? (
            <>
              <Text style={styles.miniTitle}>Stato dell'intervento</Text>
              <Rule color="#999" thickness={0.5} bottom={3} />
              <Text>{stato}</Text>
            </>
          ) : null}

          <View style={styles.firmeRow} wrap={false}>
            <View style={styles.firmaCol}>
              <Text style={styles.firmaLabel}>Firma del Tecnico</Text>
              {firme?.firmaTecnico ? <Image src={firme.firmaTecnico} style={styles.firmaImg} /> : null}
            </View>
            <View style={styles.firmaCol}>
              <Text style={styles.firmaLabel}>Firma del Cliente</Text>
              {firme?.firmaCliente ? <Image src={firme.firmaCliente} style={styles.firmaImg} /> : null}
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>EMME 3 S.r.l. - Your lab choice</Text>
          <Text>{footerDocInfo}</Text>
          <Text render={({ pageNumber, totalPages }) => `Pagina ${pageNumber} di ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
};

export default RapportinoPdfDocument;
