import { db, prisma } from '../config/db.js';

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

  static async updateProfile(id, name) {
    await db.prepare(`
      UPDATE users SET name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?
    `).run(name.trim(), id);
    return User.findById(id);
  }

  static async deleteAccount(id) {
    return prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe('DELETE FROM applications WHERE student_id = ?', id);
      return transaction.$executeRawUnsafe('DELETE FROM users WHERE id = ?', id);
    });
  }
}

export default User;
