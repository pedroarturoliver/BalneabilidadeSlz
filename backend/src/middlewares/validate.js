import { AppError } from '../utils/AppError.js';

/**
 * Valida partes da requisição com schemas Zod.
 * O resultado (já convertido/tipado) fica em req.validated.
 */
export const validate =
  (schemas = {}) =>
  (req, _res, next) => {
    req.validated = {};
    for (const key of ['params', 'query', 'body']) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(req[key] ?? {});
      if (!result.success) {
        throw new AppError('Parâmetros inválidos', 422, result.error.flatten().fieldErrors);
      }
      req.validated[key] = result.data;
    }
    next();
  };
