import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Protege rotas administrativas com o header x-api-key. */
export function requireApiKey(req, _res, next) {
  const provided = Buffer.from(req.get('x-api-key') ?? '');
  const expected = Buffer.from(env.ADMIN_API_KEY);

  const valid =
    provided.length === expected.length && crypto.timingSafeEqual(provided, expected);

  if (!valid) throw AppError.unauthorized();
  next();
}
