import { Router } from 'express';
import { z } from 'zod';
import { pointController } from '../controllers/pointController.js';
import { reportController } from '../controllers/reportController.js';
import { validate } from '../middlewares/validate.js';
import { requireApiKey } from '../middlewares/requireApiKey.js';

const router = Router();

const statusEnum = z.enum(['PROPRIA', 'IMPROPRIA', 'SEM_DADOS']);
// Id de um laudo (ObjectId do Mongo): sem ele, vale o resultado mais recente
const reportId = z
  .string()
  .regex(/^[a-f\d]{24}$/i)
  .optional();
// Data no formato AAAA-MM-DD
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD')
  .transform((d) => new Date(`${d}T00:00:00Z`))
  .refine((d) => !Number.isNaN(d.getTime()), 'Data inválida');

router.get(
  '/points',
  validate({
    query: z.object({
      status: statusEnum.optional(),
      report: reportId,
      format: z.enum(['json', 'geojson']).default('json'),
    }),
  }),
  pointController.index,
);

router.get(
  '/points/:code/history',
  validate({ query: z.object({ limit: z.coerce.number().int().min(1).max(200).default(30) }) }),
  pointController.history,
);

router.get(
  '/summary',
  validate({ query: z.object({ report: reportId }) }),
  reportController.summary,
);

router.get(
  '/reports',
  validate({
    query: z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
      // Data do laudo (fim do período de monitoramento) entre from e to
      from: isoDate.optional(),
      to: isoDate.optional(),
    }),
  }),
  reportController.index,
);

router.post('/sync', requireApiKey, reportController.sync);

export default router;
