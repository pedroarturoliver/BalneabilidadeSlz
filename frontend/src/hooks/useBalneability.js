import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api.js';

/**
 * Hooks fazem o papel de "Controller": buscam os dados (Model, via services/api.js),
 * guardam o estado da tela e repassam tudo aos componentes (View), que só renderizam.
 */

export function usePoints() {
  return useQuery({ queryKey: ['points'], queryFn: () => api.getPoints() });
}

export function useSummary() {
  return useQuery({ queryKey: ['summary'], queryFn: api.getSummary });
}

export function usePointHistory(code) {
  return useQuery({
    queryKey: ['points', code, 'history'],
    queryFn: () => api.getPointHistory(code),
    enabled: Boolean(code),
  });
}

/** Estado da tela do mapa: filtro, busca e ponto selecionado. */
export function useMapController() {
  const { data: points = [], isLoading, isError } = usePoints();
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [search, setSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(null);

  const visiblePoints = useMemo(() => {
    const term = search.trim().toLowerCase();
    return points.filter(
      (p) =>
        (statusFilter === 'TODOS' || p.status === statusFilter) &&
        (!term || p.beach.toLowerCase().includes(term) || p.code.toLowerCase().includes(term)),
    );
  }, [points, statusFilter, search]);

  const selectedPoint = points.find((p) => p.code === selectedCode) ?? null;

  return {
    isLoading,
    isError,
    visiblePoints,
    selectedPoint,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    selectPoint: setSelectedCode,
  };
}
