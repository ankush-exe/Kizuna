import bcrypt from 'bcrypt';
import { db } from '../config/db.js';
import User from '../models/User.js';

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

try {
  if (!db) throw new Error('Kizuna SQLite database could not be initialized.');
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in the environment.');
  }

  const existing = User.findByEmail(ADMIN_EMAIL);
  if (existing) {
    if (existing.role === 'admin') {
      console.log('An admin account with that email already exists; no changes made.');
      process.exitCode = 0;
    } else {
      throw new Error('That email belongs to a student account. No changes made.');
    }
  } else {
    const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const admin = User.create({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: hash, role: 'admin' });
    console.log(`Admin account created for ${admin.email}.`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  db?.close();
}
