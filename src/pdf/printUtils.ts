import type { RapportinoDetail, Ricambio } from "../types/rapportino";

/**
 * Calcola l'elenco dei ricambi da stampare, applicando la logica del
 * "Kit di Manutenzione": se l'opzione di stampa è "kit_manutenzione" e
 * ci sono articoli inclusi nel kit, questi vengono sostituiti da una
 * singola riga virtuale "Kit di Manutenzione".
 * Usata sia dall'anteprima a video sia dalla generazione PDF.
 */
export const getRicambiToPrint = (data: RapportinoDetail): Ricambio[] => {
  const ana = data.anagraficaIntervento;
  const ricambi = data.ricambi || [];
  console.log("[PRINT-UTILS] getRicambiToPrint - Totale ricambi in data:", ricambi.length);
  console.log("[PRINT-UTILS] Campione primi 3 ricambi (JSON):", JSON.stringify(ricambi.slice(0, 3), null, 2));

  const list = ricambi.filter(r => {
    const qty = typeof r.quantitaUsata === "number" ? r.quantitaUsata : Number(r.quantitaUsata);
    return !isNaN(qty) && qty > 0;
  });
  console.log("[PRINT-UTILS] getRicambiToPrint - Ricambi con qta > 0:", list.length);

  const opzione = ana.opzioneStampaKit || "kit_manutenzione";

  if (ana.tipologiaIntervento === "Manutenzione" && opzione === "kit_manutenzione") {
    const hasKitItems = list.some(r => r.inclusoNelKit);
    if (hasKitItems) {
      const others = list.filter(r => !r.inclusoNelKit);
      const virtualKit: Ricambio = {
        codice: "KIT",
        descrizione: "Kit di Manutenzione",
        fonte: "Generica",
        utilizzato: true,
        quantitaUsata: 1,
        note: ""
      };
      return [virtualKit, ...others];
    }
  }
  return list;
};
