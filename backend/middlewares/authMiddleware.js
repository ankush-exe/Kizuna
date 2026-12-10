import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';

export const authMiddleware = (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    return next(httpError(401, 'Authentication required.'));
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
    const user = User.findById(Number(payload.sub));
    if (!user) return next(httpError(401, 'Invalid or expired token.'));
    req.user = user;
    return next();
  } catch {
    return next(httpError(401, 'Invalid or expired token.'));
  }
};
