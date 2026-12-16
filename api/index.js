/**
 * Entrada da API na Vercel: a mesma app Express do backend, rodando como função
 * serverless. O vercel.json manda /api/* para cá; o site estático vem de frontend/dist.
 */
import { createApp } from '../backend/src/app.js';
import { connectDatabase } from '../backend/src/config/database.js';

const app = createApp();

export default async function handler(req, res) {
  await connectDatabase();
  return app(req, res);
}
