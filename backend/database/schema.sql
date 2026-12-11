CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS internships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  description TEXT NOT NULL,
  location TEXT NOT NULL,
  internship_type TEXT NOT NULL CHECK (internship_type IN ('remote', 'onsite', 'hybrid')),
  duration TEXT NOT NULL,
  stipend TEXT NOT NULL DEFAULT '',
  requirements TEXT NOT NULL DEFAULT '[]',
  application_deadline TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  internship_id INTEGER NOT NULL REFERENCES internships(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  cover_letter TEXT NOT NULL,
  resume_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'shortlisted', 'hired', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (student_id, internship_id)
);

CREATE INDEX IF NOT EXISTS internships_status_deadline_idx ON internships(status, application_deadline);
CREATE INDEX IF NOT EXISTS applications_student_idx ON applications(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS applications_internship_idx ON applications(internship_id);

CREATE TRIGGER IF NOT EXISTS applications_student_fk_insert
BEFORE INSERT ON applications
FOR EACH ROW
WHEN NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.student_id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;

CREATE TRIGGER IF NOT EXISTS applications_internship_fk_insert
BEFORE INSERT ON applications
FOR EACH ROW
WHEN NOT EXISTS (SELECT 1 FROM internships WHERE id = NEW.internship_id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;

CREATE TRIGGER IF NOT EXISTS applications_student_fk_update
BEFORE UPDATE OF student_id ON applications
FOR EACH ROW
WHEN NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.student_id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;

CREATE TRIGGER IF NOT EXISTS applications_internship_fk_update
BEFORE UPDATE OF internship_id ON applications
FOR EACH ROW
WHEN NOT EXISTS (SELECT 1 FROM internships WHERE id = NEW.internship_id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;

CREATE TRIGGER IF NOT EXISTS users_restrict_application_delete
BEFORE DELETE ON users
FOR EACH ROW
WHEN EXISTS (SELECT 1 FROM applications WHERE student_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;

CREATE TRIGGER IF NOT EXISTS internships_restrict_application_delete
BEFORE DELETE ON internships
FOR EACH ROW
WHEN EXISTS (SELECT 1 FROM applications WHERE internship_id = OLD.id)
BEGIN
  SELECT RAISE(ABORT, 'FOREIGN KEY constraint failed');
END;
