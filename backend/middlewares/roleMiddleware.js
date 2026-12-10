import { httpError } from '../utils/httpError.js';

export const roleMiddleware = (...allowedRoles) => (req, _res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(httpError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};
