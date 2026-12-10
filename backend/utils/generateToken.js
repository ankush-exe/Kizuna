import jwt from 'jsonwebtoken';

export const generateToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }

  return jwt.sign(
    { role: user.role },
    secret,
    { subject: String(user.id), expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  );
};
