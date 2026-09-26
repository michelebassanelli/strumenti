import { useState } from 'react';
import { Layout } from 'antd';
import StrumentiList from './pages/StrumentiList';
import StrumentoDetail from './pages/StrumentoDetail';
import type { StrumentoFiltri } from './types';

const { Content } = Layout;

export type ViewState = {
  view: 'list' | 'detail';
  codice?: string;
};

function App() {
  const [history, setHistory] = useState<ViewState[]>([{ view: 'list' }]);
  const currentView = history[history.length - 1] || { view: 'list' };
  const [activeFilters, setActiveFilters] = useState<StrumentoFiltri | null>(null);

  const navigateTo = (view: 'list' | 'detail' | 'back', codice?: string) => {
    if (view === 'back') {
      setHistory([{ view: 'list' }]);
    } else if (view === 'list') {
      setHistory([{ view: 'list' }]);
    } else {
      setHistory((prev) => [...prev, { view, codice }]);
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* <Header style={{ background: '#0095db', padding: '0 24px', display: 'flex', alignItems: 'center' }}>
        <h1 style={{ color: 'white', alignItems:'center',  margin: 0, fontSize: '22px' }}>Anagrafica Strumenti</h1>
      </Header> */}
      <Content style={{ padding: '24px', margin: 0, minHeight: 280 }}>
        {currentView.view === 'list' && (
          <StrumentiList 
            onNavigate={navigateTo} 
            activeFilters={activeFilters}
            setActiveFilters={setActiveFilters}
          />
        )}
        {currentView.view === 'detail' && currentView.codice && (
          <StrumentoDetail 
            key={currentView.codice}
            codice={currentView.codice} 
            onNavigate={navigateTo} 
          />
        )}
      </Content>
    </Layout>
  );
}

export default App;
