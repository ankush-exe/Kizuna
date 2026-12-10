import { db } from '../config/db.js';

const select = `
  SELECT a.id, a.student_id, a.internship_id, a.cover_letter, a.resume_url, a.status,
    a.created_at, a.updated_at, u.name AS student_name, u.email AS student_email,
    i.title AS internship_title, i.company AS internship_company
  FROM applications a
  JOIN users u ON u.id = a.student_id
  JOIN internships i ON i.id = a.internship_id
`;

const serialize = (row) => row && ({
  id: row.id,
  student: { id: row.student_id, name: row.student_name, email: row.student_email },
  internship: { id: row.internship_id, title: row.internship_title, company: row.internship_company },
  coverLetter: row.cover_letter,
  resumeUrl: row.resume_url,
  status: row.status,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

class Application {
  static async create({ studentId, internshipId, coverLetter, resumeUrl }) {
    const result = await db.prepare(`
      INSERT INTO applications (student_id, internship_id, cover_letter, resume_url)
      VALUES (?, ?, ?, ?)
    `).run(studentId, internshipId, coverLetter, resumeUrl ?? null);
    return Application.findById(Number(result.lastInsertRowid));
  }

  static async findById(id) {
    return serialize(await db.prepare(`${select} WHERE a.id = ?`).get(id));
  }

  static async list({ studentId, limit = 20, offset = 0 } = {}) {
    const where = studentId === undefined ? '' : 'WHERE a.student_id = ?';
    const params = studentId === undefined ? [limit, offset] : [studentId, limit, offset];
    const rows = await db.prepare(`${select} ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`).all(...params);
    const count = studentId === undefined
      ? (await db.prepare('SELECT COUNT(*) AS count FROM applications').get()).count
      : (await db.prepare('SELECT COUNT(*) AS count FROM applications WHERE student_id = ?').get(studentId)).count;
    return { items: rows.map(serialize), total: count };
  }

  static async updateStatus(id, status) {
    await db.prepare(`UPDATE applications SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
      .run(status, id);
    return Application.findById(id);
  }
}

export default Application;
