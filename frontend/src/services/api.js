import axios from 'axios';

/** Camada "Model" do frontend: única parte que conhece a API HTTP. */
const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api/v1',
  timeout: 15_000,
});

export const api = {
  getPoints: (params) => http.get('/points', { params }).then((r) => r.data),
  getPointHistory: (code) => http.get(`/points/${code}/history`).then((r) => r.data),
  getSummary: () => http.get('/summary').then((r) => r.data),
};
