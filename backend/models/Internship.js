import { db } from '../config/db.js';

const serialize = (row) => row && ({
  id: row.id,
  title: row.title,
  company: row.company,
  description: row.description,
  location: row.location,
  internshipType: row.internship_type,
  duration: row.duration,
  stipend: row.stipend,
  requirements: JSON.parse(row.requirements),
  applicationDeadline: row.application_deadline,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const columns = `id, title, company, description, location, internship_type,
  duration, stipend, requirements, application_deadline, status, created_at, updated_at`;

class Internship {
  static findById(id) {
    return serialize(db.prepare(`SELECT ${columns} FROM internships WHERE id = ?`).get(id));
  }

  static list({ query = '', status = 'active', limit = 20, offset = 0 }) {
    const where = [];
    const params = [];
    if (status !== 'all') {
      where.push('status = ?');
      params.push(status);
    }
    if (query) {
      where.push('(title LIKE ? COLLATE NOCASE OR company LIKE ? COLLATE NOCASE)');
      params.push(`%${query}%`, `%${query}%`);
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db.prepare(`SELECT ${columns} FROM internships ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);
    const total = db.prepare(`SELECT COUNT(*) AS count FROM internships ${clause}`).get(...params).count;
    return { items: rows.map(serialize), total };
  }

  static create(input) {
    const result = db.prepare(`
      INSERT INTO internships
        (title, company, description, location, internship_type, duration, stipend,
         requirements, application_deadline, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.title, input.company, input.description, input.location, input.internshipType,
      input.duration, String(input.stipend ?? ''), JSON.stringify(input.requirements ?? []),
      input.applicationDeadline, input.status ?? 'active',
    );
    return Internship.findById(Number(result.lastInsertRowid));
  }

  static update(id, input) {
    db.prepare(`
      UPDATE internships SET title = ?, company = ?, description = ?, location = ?,
        internship_type = ?, duration = ?, stipend = ?, requirements = ?,
        application_deadline = ?, status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ?
    `).run(
      input.title, input.company, input.description, input.location, input.internshipType,
      input.duration, String(input.stipend ?? ''), JSON.stringify(input.requirements ?? []),
      input.applicationDeadline, input.status, id,
    );
    return Internship.findById(id);
  }

  static delete(id) {
    return db.prepare('DELETE FROM internships WHERE id = ?').run(id).changes > 0;
  }

  static hasApplications(id) {
    return Boolean(db.prepare('SELECT 1 FROM applications WHERE internship_id = ? LIMIT 1').get(id));
  }
}

export default Internship;
