import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
const router = Router();
router.get('/', (_req, res) => res.json(db.prepare('SELECT * FROM company_profile ORDER BY id LIMIT 1').get()));
router.put('/', authenticate, allowRoles('admin'), (req, res) => {
  const fields = ['company_name','about_text','shopee_url','contact_phone','seo_title','seo_description','seo_keywords'];
  const current = db.prepare('SELECT id FROM company_profile ORDER BY id LIMIT 1').get();
  if (!req.body.company_name?.trim()) return res.status(400).json({ message: 'Nama perusahaan wajib diisi' });
  const values = fields.map((key) => req.body[key] ?? '');
  db.prepare(`UPDATE company_profile SET ${fields.map((key) => `${key}=?`).join(',')}, updated_by=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
    .run(...values, req.user.id, current.id);
  res.json(db.prepare('SELECT * FROM company_profile WHERE id=?').get(current.id));
});
export default router;
