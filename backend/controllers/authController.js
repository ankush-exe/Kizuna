import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { httpError } from '../utils/httpError.js';

const duplicateError = (error) => error?.code === 'SQLITE_CONSTRAINT_UNIQUE';

export const register = async (req, res) => {
  const { name, email, password } = req.validated.body;
  if (await User.findByEmail(email)) throw httpError(409, 'An account with this email already exists.');

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: passwordHash, role: 'student' });
    return res.status(201).json({ success: true, message: 'Student registered successfully.', data: { user } });
  } catch (error) {
    if (duplicateError(error)) throw httpError(409, 'An account with this email already exists.');
    throw error;
  }
};

export const login = async (req, res) => {
  const { email, password } = req.validated.body;
  const userWithPassword = await User.findByEmail(email);
  const isValid = userWithPassword && await bcrypt.compare(password, userWithPassword.password);
  if (!isValid) throw httpError(401, 'Invalid email or password.');

  const user = await User.findById(userWithPassword.id);
  return res.json({
    success: true,
    message: 'Login successful.',
    data: { token: generateToken(user), user },
  });
};

export const me = (req, res) => res.json({
  success: true,
  message: 'Profile retrieved successfully.',
  data: { user: req.user },
});
