import { db } from '../config/db.js';

const toPublicUser = ({ id, name, email, role, created_at: createdAt, updated_at: updatedAt }) => ({
  id, name, email, role, createdAt, updatedAt,
});

class User {
  static findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  }

  static findById(id) {
    const user = db.prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?').get(id);
    return user ? toPublicUser(user) : null;
  }

  static create({ name, email, password, role = 'student' }) {
    const result = db.prepare(`
      INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)
    `).run(name.trim(), email.trim().toLowerCase(), password, role);
    return User.findById(Number(result.lastInsertRowid));
  }
}

export default User;
