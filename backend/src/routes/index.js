import { Router } from 'express';
import { z } from 'zod';
import { pointController } from '../controllers/pointController.js';
import { reportController } from '../controllers/reportController.js';
import { validate } from '../middlewares/validate.js';
import { requireApiKey } from '../middlewares/requireApiKey.js';

const router = Router();

const statusEnum = z.enum(['PROPRIA', 'IMPROPRIA', 'SEM_DADOS']);

router.get(
  '/points',
  validate({
    query: z.object({
      status: statusEnum.optional(),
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

router.get('/summary', reportController.summary);

router.get(
  '/reports',
  validate({
    query: z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(20),
    }),
  }),
  reportController.index,
);

router.post('/sync', requireApiKey, reportController.sync);

export default router;
