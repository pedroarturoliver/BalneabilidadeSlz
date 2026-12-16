import axios from 'axios';

/** Camada "Model" do frontend: única parte que conhece a API HTTP. */
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 15_000,
});

export const api = {
  // report: id do laudo escolhido; sem ele, a API usa o resultado mais recente
  getPoints: (params) => http.get('/points', { params }).then((r) => r.data),
  getPointHistory: (code) => http.get(`/points/${code}/history`).then((r) => r.data),
  getSummary: (params) => http.get('/summary', { params }).then((r) => r.data),
  getReports: (params) => http.get('/reports', { params }).then((r) => r.data),
};
