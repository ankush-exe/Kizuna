import { authMiddleware } from './authMiddleware.js';

export const optionalAuthMiddleware = (req, res, next) => {
  if (!req.get('authorization')) return next();
  return authMiddleware(req, res, next);
};
