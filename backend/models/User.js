import { db } from '../config/db.js';

const toPublicUser = ({ id, name, email, role, created_at: createdAt, updated_at: updatedAt }) => ({
  id, name, email, role, createdAt, updatedAt,
});

class User {
  static async findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  }

  static async findById(id) {
    const user = await db.prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?').get(id);
    return user ? toPublicUser(user) : null;
  }

  static async create({ name, email, password, role = 'student' }) {
    const result = await db.prepare(`
      INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)
    `).run(name.trim(), email.trim().toLowerCase(), password, role);
    return User.findById(Number(result.lastInsertRowid));
  }
}

export default User;
