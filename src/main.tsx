import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfigProvider } from 'antd'
import itIT from 'antd/locale/it_IT'
import App from './App'
import './index.css'

console.log("[DEBUG-INIT] Plugin JS Strumenti caricato.");

// opzionale: esponi React per debug ARXivar
(window as unknown as Record<string, unknown>).React = React;
(window as unknown as Record<string, unknown>).ReactDOM = ReactDOM;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

// riferimento globale al root React
let reactRootInstance: ReactDOM.Root | null = null;

function mountReactApp() {
  const host = document.getElementById('cx_strumenti');

  if (!host) {
    console.log("[DEBUG-MOUNT] Host cx_strumenti non presente, skip.");
    return;
  }

  // nodo dedicato a React
  let reactRoot = document.getElementById("react-root");

  if (!reactRoot) {
    console.log("[DEBUG-MOUNT] Creo react-root");

    reactRoot = document.createElement("div");
    reactRoot.id = "react-root";

    // pulisce "Caricamento plugin..."
    host.innerHTML = "";
    host.appendChild(reactRoot);
  }

  // stile difensivo (ARXivar tende a toccare il layout)
  host.style.width = "100%";
  host.style.maxWidth = "none";
  host.style.margin = "0";
  host.style.padding = "0";
  host.style.minHeight = "100dvh";

  reactRoot.style.width = "100%";
  reactRoot.style.minHeight = "100dvh";

  // crea il root solo una volta
  if (!reactRootInstance) {
    console.log("[DEBUG-MOUNT] createRoot()");
    reactRootInstance = ReactDOM.createRoot(reactRoot);
  }

  console.log("[DEBUG-MOUNT] render()");
  reactRootInstance.render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}>
        <ConfigProvider 
          locale={itIT}
          theme={{
            token: {
              fontFamily: "'Inter', sans-serif",
              colorPrimary: '#1677ff',
              borderRadius: 6,
              zIndexPopupBase: 2500,
            }
          }}
        >
          <App />
        </ConfigProvider>
      </QueryClientProvider>
    </React.StrictMode>,
  );
}

/**
 * Osserva il DOM:
 * - monta quando il container appare
 * - resetta quando scompare (cambio tab ARXivar)
 */
function observeArxivarLifecycle() {
  const observer = new MutationObserver(() => {
    const host = document.getElementById('cx_strumenti');

    // tab ARXivar CHIUSO â†’ reset stato React
    if (!host && reactRootInstance) {
      console.log("[DEBUG-CLEANUP] Host cx_strumenti rimosso, reset React root");
      reactRootInstance = null;
      return;
    }

    // tab ARXivar APERTO â†’ mount
    if (host && !reactRootInstance) {
      mountReactApp();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

// primo tentativo immediato
mountReactApp();

// lifecycle ARXivar (tab switch)
observeArxivarLifecycle();

