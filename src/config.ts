/**
 * Configurazione globale dell'applicazione.
 * Qui è possibile impostare se utilizzare i mock o le API reali,
 * e definire l'URL di base per le chiamate API.
 */
export const CONFIG = {
  // Se true, l'applicazione utilizzerà dati fittizi locali invece di chiamare il server.
  // Di default legge dalla variabile d'ambiente VITE_USE_MOCK, altrimenti è true.
  useMock: import.meta.env.VITE_USE_MOCK !== undefined 
    ? import.meta.env.VITE_USE_MOCK === "true" 
    : true,

  // URL di base per le API. Se vuoto, le chiamate saranno relative alla root dell'app.
  // Esempio: "https://api.esempio.it" oppure "/plugin/gest-rapp"
  apiBaseUrl: import.meta.env.VITE_API_URL || "",

  // URL di base per le API ARXivarNextWebApi (es. https://documentale.emme3-srl.it/ARXivarNextWebApi)
  arxivarNextApiUrl: import.meta.env.VITE_ARXIVAR_NEXT_API_URL || (
    import.meta.env.VITE_API_URL
      ? import.meta.env.VITE_API_URL.replace(/\/ARXServiceAPI\/?$/, "/ARXivarNextWebApi")
      : "/ARXivarNextWebApi"
  ),

  // Parametri di autenticazione per ARXivar Next Web API in modalità debug
  isDebug: import.meta.env.VITE_IS_DEBUG === "true",
  debugToken: import.meta.env.VITE_TOKEN || "",
};
