import type { RapportinoDetail, Ricambio } from "../types/rapportino";

export const getRicambiToPrint = (data: RapportinoDetail): Ricambio[] => {
  const ana = data.anagraficaIntervento;
  const list = (data.ricambi || []).filter(r => r.quantitaUsata > 0);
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
