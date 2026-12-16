import { useEffect, useRef, useState } from 'react';
import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { BeachMap } from './components/BeachMap.jsx';
import { PointDetails } from './components/PointDetails.jsx';
import { ContactPage } from './components/ContactPage.jsx';
import { FaqPage } from './components/FaqPage.jsx';
import { useMapController } from './hooks/useBalneability.js';

const pages = [
  { path: '/', label: 'Mapa' },
  { path: '/perguntas-frequentes', label: 'Perguntas frequentes', Component: FaqPage },
  { path: '/fale-conosco', label: 'Fale conosco', Component: ContactPage },
];

function getCurrentPage() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return pages.find((page) => page.path === path) ?? pages[0];
}

export default function App() {
  const [page, setPage] = useState(getCurrentPage);
  const previousPage = useRef(page);
  const controller = useMapController();
  const { Component } = page;

  useEffect(() => {
    const handlePopState = () => setPage(getCurrentPage());
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = page.Component
      ? `${page.label} | Balneabilidade São Luís`
      : 'Balneabilidade São Luís';

    if (previousPage.current !== page) {
      document.getElementById('conteudo-principal')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      previousPage.current = page;
    }
  }, [page]);

  function navigate(event, path) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    if (window.location.pathname === path) return;

    window.history.pushState(null, '', path);
    setPage(getCurrentPage());
  }

  return (
    <div className="site-shell">
      <Header pages={pages} activePath={page.path} onNavigate={navigate} controller={controller} />
      {Component ? (
        <Component />
      ) : (
        <div className="map-layout">
          <Sidebar {...controller} />
          <main
            className="map-area"
            id="conteudo-principal"
            tabIndex={-1}
            aria-label="Mapa de São Luís"
          >
            <BeachMap
              points={controller.visiblePoints}
              selectedPoint={controller.selectedPoint}
              onSelect={controller.selectPoint}
            />
            {controller.selectedPoint && (
              <PointDetails
                point={controller.selectedPoint}
                onClose={() => controller.selectPoint(null)}
              />
            )}
          </main>
        </div>
      )}
    </div>
  );
}
