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

export const DEFAULT_TRASFERISCI_URL = "https://documentale.emme3-srl.it/ARXivarNextWebPortal/#!/masks/2afb17edfc414f42ab1aef82806e0943/f7a211db424f445097cfb8269dad57e6";

export interface RuntimeConfig {
  trasferisciUrl?: string;
  urlTrasferisci?: string;
  [key: string]: unknown;
}

let runtimeConfigCache: RuntimeConfig | null = null;

export const loadRuntimeConfig = async (): Promise<RuntimeConfig> => {
  if (runtimeConfigCache) {
    return runtimeConfigCache;
  }

  const candidateUrls: string[] = [];

  try {
    if (import.meta.url) {
      candidateUrls.push(new URL(/* @vite-ignore */ '../config.json', import.meta.url).href);
      candidateUrls.push(new URL(/* @vite-ignore */ './config.json', import.meta.url).href);
    }
  } catch {
    // ignore
  }

  candidateUrls.push('./config.json', '/config.json', 'config.json');

  for (const url of candidateUrls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        if (json && typeof json === 'object') {
          runtimeConfigCache = json as RuntimeConfig;
          return runtimeConfigCache;
        }
      }
    } catch {
      // try next candidate
    }
  }

  runtimeConfigCache = {
    trasferisciUrl: DEFAULT_TRASFERISCI_URL,
    urlTrasferisci: DEFAULT_TRASFERISCI_URL,
  };
  return runtimeConfigCache;
};
