import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from './db.js';
import { authRequired } from './auth.js';
import { STATUSES, validateApplication } from './validation.js';

export const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '2mb' }));
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Name, valid email, and password of at least 8 characters are required' });
  }
  const normalizedEmail = email.trim().toLowerCase();
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare('INSERT INTO users(name,email,password_hash) VALUES(?,?,?)').run(name.trim(), normalizedEmail, hash);
    const user = { id: Number(result.lastInsertRowid), name: name.trim(), email: normalizedEmail };
    const token = jwt.sign({ sub: String(user.id), email: user.email }, process.env.JWT_SECRET || 'dev-only-change-me', { expiresIn: '7d' });
    return res.status(201).json({ token, user });
  } catch (err) {
    if (String(err.code).includes('SQLITE_CONSTRAINT')) return res.status(409).json({ error: 'An account with this email already exists' });
    return res.status(500).json({ error: 'Could not create account' });
  }
});
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ error: 'Email and password are required' });
  const user = db.prepare('SELECT id,name,email,password_hash FROM users WHERE email=?').get(email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Incorrect email or password' });
  const token = jwt.sign({ sub: String(user.id), email: user.email }, process.env.JWT_SECRET || 'dev-only-change-me', { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.use('/api', authRequired);

// ================= PROFILE APIs =================

// Get logged-in user's profile
app.get('/api/profile', (req, res) => {
  const user = db.prepare(`
    SELECT id, name, email, phone, location,
           professional_title, bio, avatar_data, created_at
    FROM users
    WHERE id = ?
  `).get(req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json(user);
});

// Update logged-in user's profile
app.put('/api/profile', (req, res) => {
  const {
    name,
    phone,
    location,
    professional_title,
    bio,
    avatar_data
  } = req.body || {};

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const fields = {
    name: name.trim(),
    phone: phone ?? '',
    location: location ?? '',
    professional_title: professional_title ?? '',
    bio: bio ?? '',
    avatar_data: avatar_data ?? ''
  };

  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'string') {
      return res.status(400).json({
        error: `${key} must be text`
      });
    }
  }

  if (fields.name.length > 100 ||
      fields.phone.length > 30 ||
      fields.location.length > 100 ||
      fields.professional_title.length > 100 ||
      fields.bio.length > 1000) {
    return res.status(400).json({
      error: 'One or more profile fields are too long'
    });
  }

  // Accept only small PNG, JPEG or WebP profile images.
  if (fields.avatar_data &&
      (!/^data:image\/(png|jpeg|webp);base64,/.test(fields.avatar_data) ||
       fields.avatar_data.length > 700000)) {
    return res.status(400).json({
      error: 'Profile image must be a PNG, JPEG or WebP under approximately 500 KB'
    });
  }

  const result = db.prepare(`
    UPDATE users
    SET name = ?,
        phone = ?,
        location = ?,
        professional_title = ?,
        bio = ?,
        avatar_data = ?
    WHERE id = ?
  `).run(
    fields.name,
    fields.phone,
    fields.location,
    fields.professional_title,
    fields.bio,
    fields.avatar_data,
    req.user.id
  );

  if (!result.changes) {
    return res.status(404).json({ error: 'User not found' });
  }

  const updatedUser = db.prepare(`
    SELECT id, name, email, phone, location,
           professional_title, bio, avatar_data, created_at
    FROM users
    WHERE id = ?
  `).get(req.user.id);

  res.json({
    message: 'Profile updated successfully',
    user: updatedUser
  });
});

// Change account password
app.put('/api/profile/password', async (req, res) => {
  const { current_password, new_password } = req.body || {};

  if (typeof current_password !== 'string' ||
      typeof new_password !== 'string') {
    return res.status(400).json({
      error: 'Both passwords are required'
    });
  }

  if (new_password.length < 8 || new_password.length > 72) {
    return res.status(400).json({
      error: 'New password must contain 8 to 72 characters'
    });
  }

  const user = db.prepare(`
    SELECT password_hash FROM users WHERE id = ?
  `).get(req.user.id);

  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const validPassword = await bcrypt.compare(
    current_password,
    user.password_hash
  );

  if (!validPassword) {
    return res.status(401).json({
      error: 'Current password is incorrect'
    });
  }

  const newHash = await bcrypt.hash(new_password, 12);

  db.prepare(`
    UPDATE users SET password_hash = ? WHERE id = ?
  `).run(newHash, req.user.id);

  res.json({
    message: 'Password changed successfully'
  });
});

// ================= END PROFILE APIs =================

const selectApps = `SELECT id,company,title,status,location,salary,job_url,description,notes,applied_date,reminder_date,created_at,updated_at FROM applications`;
app.get('/api/applications', (req, res) => {
  const { q = '', status = '', sort = 'newest' } = req.query;
  const clauses = ['user_id = ?']; const params = [req.user.id];
  if (status && STATUSES.includes(status)) { clauses.push('status = ?'); params.push(status); }
  if (q) { clauses.push('(company LIKE ? OR title LIKE ? OR location LIKE ?)'); const term = `%${String(q).slice(0, 100)}%`; params.push(term, term, term); }
  const order = sort === 'company' ? 'company COLLATE NOCASE ASC' : 'created_at DESC';
  const rows = db.prepare(`${selectApps} WHERE ${clauses.join(' AND ')} ORDER BY ${order}`).all(...params);
  res.json(rows);
});
app.get('/api/dashboard', (req, res) => {
  const counts = db.prepare('SELECT status, COUNT(*) AS count FROM applications WHERE user_id=? GROUP BY status').all(req.user.id);
  const total = db.prepare('SELECT COUNT(*) AS count FROM applications WHERE user_id=?').get(req.user.id).count;
  const upcoming = db.prepare(`${selectApps} WHERE user_id=? AND reminder_date <> '' AND reminder_date >= date('now') ORDER BY reminder_date ASC LIMIT 8`).all(req.user.id);
  res.json({ total, counts: Object.fromEntries(counts.map(x => [x.status, x.count])), upcoming });
});
app.post('/api/applications', (req, res) => {
  const errors = validateApplication(req.body || {}); if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const b = req.body;
  const result = db.prepare(`INSERT INTO applications(user_id,company,title,status,location,salary,job_url,description,notes,applied_date,reminder_date) VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(
    req.user.id, b.company.trim(), b.title.trim(), b.status || 'Applied', b.location || '', b.salary || '', b.job_url || '', b.description || '', b.notes || '', b.applied_date || '', b.reminder_date || '');
  res.status(201).json(db.prepare(`${selectApps} WHERE id=? AND user_id=?`).get(result.lastInsertRowid, req.user.id));
});
app.put('/api/applications/:id', (req, res) => {
  const existing = db.prepare('SELECT id FROM applications WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!existing) return res.status(404).json({ error: 'Application not found' });
  const b = req.body || {}; const errors = validateApplication({ company: b.company ?? 'ok', title: b.title ?? 'ok', ...b });
  if (errors.length) return res.status(400).json({ error: errors.join('. ') });
  const allowed = ['company', 'title', 'status', 'location', 'salary', 'job_url', 'description', 'notes', 'applied_date', 'reminder_date'];
  const current = db.prepare(`${selectApps} WHERE id=? AND user_id=?`).get(req.params.id, req.user.id);
  const merged = { ...current, ...Object.fromEntries(allowed.filter(k => b[k] !== undefined).map(k => [k, b[k]])) };
  if (!STATUSES.includes(merged.status)) return res.status(400).json({ error: 'Invalid status' });
  db.prepare(`UPDATE applications SET company=?,title=?,status=?,location=?,salary=?,job_url=?,description=?,notes=?,applied_date=?,reminder_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?`).run(...allowed.map(k => merged[k] ?? ''), req.params.id, req.user.id);
  res.json(db.prepare(`${selectApps} WHERE id=? AND user_id=?`).get(req.params.id, req.user.id));
});
app.delete('/api/applications/:id', (req, res) => {
  const result = db.prepare('DELETE FROM applications WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  if (!result.changes) return res.status(404).json({ error: 'Application not found' });
  res.status(204).end();
});
app.get('/api/applications/:id/interviews', (req, res) => {
  const owned = db.prepare('SELECT id FROM applications WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!owned) return res.status(404).json({ error: 'Application not found' });
  res.json(db.prepare('SELECT id,application_id,interview_date,interview_type,notes FROM interviews WHERE application_id=? ORDER BY interview_date').all(req.params.id));
});
app.post('/api/applications/:id/interviews', (req, res) => {
  const owned = db.prepare('SELECT id FROM applications WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!owned) return res.status(404).json({ error: 'Application not found' });
  const { interview_date, interview_type = 'Other', notes = '' } = req.body || {};
  if (typeof interview_date !== 'string' || !interview_date.trim()) return res.status(400).json({ error: 'Interview date is required' });
  const result = db.prepare('INSERT INTO interviews(application_id,interview_date,interview_type,notes) VALUES(?,?,?,?)').run(req.params.id, interview_date, interview_type, notes);
  res.status(201).json(db.prepare('SELECT id,application_id,interview_date,interview_type,notes FROM interviews WHERE id=?').get(result.lastInsertRowid));
});
app.delete('/api/interviews/:id', (req, res) => {
  const result = db.prepare('DELETE FROM interviews WHERE id IN (SELECT i.id FROM interviews i JOIN applications a ON a.id=i.application_id WHERE i.id=? AND a.user_id=?)').run(req.params.id, req.user.id);
  if (!result.changes) return res.status(404).json({ error: 'Interview not found' });
  res.status(204).end();
});
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Unexpected server error' }); });
