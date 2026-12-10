import { httpError } from '../utils/httpError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) return next(httpError(422, 'Request validation failed.'));
  req.validated ??= {};
  req.validated[source] = result.data;
  return next();
};
