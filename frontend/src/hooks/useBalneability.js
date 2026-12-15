import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api.js';

function searchableText(value) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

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
  const [statusFilter, updateStatusFilter] = useState('TODOS');
  const [search, updateSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(null);

  const visiblePoints = useMemo(() => {
    const term = searchableText(search.trim());
    const code = term.startsWith('ponto ') ? term.slice(6).trimStart() : term;
    return points.filter(
      (p) =>
        (statusFilter === 'TODOS' || p.status === statusFilter) &&
        (!term || searchableText(p.beach).includes(term) || p.code.toLowerCase().includes(code)),
    );
  }, [points, statusFilter, search]);

  const selectedPoint = points.find((p) => p.code === selectedCode) ?? null;

  function setStatusFilter(value) {
    updateStatusFilter(value);
    setSelectedCode(null);
  }

  function setSearch(value) {
    updateSearch(value);
    setSelectedCode(null);
  }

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
