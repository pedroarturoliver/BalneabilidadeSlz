import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { BeachMap } from './components/BeachMap.jsx';
import { PointDetails } from './components/PointDetails.jsx';
import { useMapController } from './hooks/useBalneability.js';

export default function App() {
  const controller = useMapController();

  return (
    <div className="layout">
      <Header />
      <Sidebar {...controller} />
      <main className="map-area">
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
  );
}
