import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { databaseTarget } from '../config/db.js';

export const authMiddleware = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization?.startsWith('Bearer ')) {
    console.warn('[auth]', { event: 'request_missing_bearer', database: databaseTarget });
    return next(httpError(401, 'Authentication required.'));
  }

  let payload;
  try {
    payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    console.warn('[auth]', { event: 'token_rejected', database: databaseTarget });
    return next(httpError(401, 'Invalid or expired token.'));
  }
  const user = await User.findById(Number(payload.sub));
  if (!user) {
    console.warn('[auth]', { event: 'token_subject_missing', database: databaseTarget });
    return next(httpError(401, 'Invalid or expired token.'));
  }
  req.user = user;
  return next();
});
