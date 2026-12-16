import { useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../services/api.js';

function searchableText(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Hooks fazem o papel de "Controller": buscam os dados (Model, via services/api.js),
 * guardam o estado da tela e repassam tudo aos componentes (View), que só renderizam.
 */

// Ao trocar de laudo, mantém os dados anteriores na tela até os novos chegarem
export function usePoints(reportId) {
  return useQuery({
    queryKey: ['points', reportId ?? 'latest'],
    queryFn: () => api.getPoints({ report: reportId ?? undefined }),
    placeholderData: keepPreviousData,
  });
}

export function useSummary(reportId) {
  return useQuery({
    queryKey: ['summary', reportId ?? 'latest'],
    queryFn: () => api.getSummary({ report: reportId ?? undefined }),
    placeholderData: keepPreviousData,
  });
}

/**
 * Laudos que podem ser carregados no painel, paginados.
 * from/to (AAAA-MM-DD): data do laudo (fim do período) dentro do intervalo.
 */
export function useReports({ page = 1, from = '', to = '' } = {}) {
  return useQuery({
    queryKey: ['reports', page, from, to],
    queryFn: () =>
      api.getReports({
        page,
        limit: REPORTS_PER_PAGE,
        from: from || undefined,
        to: to || undefined,
      }),
    placeholderData: keepPreviousData,
  });
}

export const REPORTS_PER_PAGE = 10;

export function usePointHistory(code) {
  return useQuery({
    queryKey: ['points', code, 'history'],
    queryFn: () => api.getPointHistory(code),
    enabled: Boolean(code),
  });
}

/** Estado da tela do mapa: laudo, filtros, busca e ponto selecionado. */
export function useMapController() {
  const [reportId, setReportId] = useState(null); // null = laudo mais recente
  const { data: points = [], isLoading, isError } = usePoints(reportId);
  // Enquanto o laudo escolhido carrega, summary ainda é o do laudo anterior
  const { data: summary, isPlaceholderData: isReportLoading } = useSummary(reportId);
  const [statusFilter, updateStatusFilter] = useState('TODOS');
  const [beachFilter, updateBeachFilter] = useState('TODAS');
  const [search, updateSearch] = useState('');
  const [selectedCode, setSelectedCode] = useState(null);

  // Praias com a quantidade de pontos de cada uma, para o filtro por praia
  const beaches = useMemo(() => {
    const counts = new Map();
    for (const p of points) counts.set(p.beach, (counts.get(p.beach) ?? 0) + 1);
    return [...counts]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [points]);

  const visiblePoints = useMemo(() => {
    const term = searchableText(search.trim());
    const code = term.startsWith('ponto ') ? term.slice(6).trimStart() : term;
    return points.filter(
      (p) =>
        (statusFilter === 'TODOS' || p.status === statusFilter) &&
        (beachFilter === 'TODAS' || p.beach === beachFilter) &&
        (!term || searchableText(p.beach).includes(term) || p.code.toLowerCase().includes(code)),
    );
  }, [points, statusFilter, beachFilter, search]);

  const selectedPoint = points.find((p) => p.code === selectedCode) ?? null;

  function setStatusFilter(value) {
    updateStatusFilter(value);
    setSelectedCode(null);
  }

  function setBeachFilter(value) {
    updateBeachFilter(value);
    setSelectedCode(null);
  }

  function setSearch(value) {
    updateSearch(value);
    setSelectedCode(null);
  }

  return {
    isLoading,
    isError,
    summary,
    isReportLoading,
    reportId,
    // Trocar de laudo mantém o ponto aberto, que passa a mostrar o resultado no laudo escolhido
    setReportId,
    visiblePoints,
    selectedPoint,
    statusFilter,
    setStatusFilter,
    beaches,
    beachFilter,
    setBeachFilter,
    search,
    setSearch,
    selectPoint: setSelectedCode,
  };
}
