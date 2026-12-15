import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';

const router = Router();
const publicUser = (user) => ({ id: user.id, full_name: user.full_name, email: user.email, phone_number: user.phone_number, role: user.role, business_name: user.business_name, shipping_address: user.shipping_address });

router.post('/register', (req, res) => {
  const { full_name, email, password, phone_number, business_name, shipping_address } = req.body;
  if (!full_name?.trim() || !email?.trim() || !password || !phone_number?.trim() || !business_name?.trim() || !shipping_address?.trim()) {
    return res.status(400).json({ message: 'Semua isian wajib dilengkapi' });
  }
  if (String(password).length < 8) return res.status(400).json({ message: 'Password minimal 8 karakter' });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase())) return res.status(409).json({ message: 'Email sudah terdaftar' });
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = db.prepare(`INSERT INTO users (full_name,email,password_hash,phone_number,role,business_name,shipping_address)
      VALUES (?,?,?,?,?,?,?)`).run(full_name.trim(), email.trim().toLowerCase(), hash, phone_number.trim(), 'distributor', business_name.trim(), shipping_address.trim());
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(Number(result.lastInsertRowid));
    return res.status(201).json({ message: 'Pendaftaran berhasil. Silakan masuk.', user: publicUser(user) });
  } catch (error) { return res.status(400).json({ message: 'Data pendaftaran tidak valid' }); }
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email dan password wajib diisi' });
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ message: 'Email atau password salah' });
  const token = jwt.sign({ id: user.id, role: user.role, email: user.email }, process.env.JWT_SECRET || 'dev-secret-ganti-di-env', { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
  return res.json({ token, user: publicUser(user) });
});

router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
  return res.json({ user: publicUser(user) });
});
export default router;
