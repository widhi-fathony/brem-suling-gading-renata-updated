import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
const router = Router();
const admin = [authenticate, allowRoles('admin')];
router.get('/', (_req,res) => res.json(db.prepare('SELECT * FROM categories ORDER BY category_name').all()));
router.post('/', ...admin, (req,res) => {
  const { category_name, slug, description='' } = req.body;
  if (!category_name?.trim() || !slug?.trim() || !/^[a-z0-9-]+$/.test(slug)) return res.status(400).json({message:'Nama dan slug kategori wajib diisi. Slug harus huruf kecil dan tanpa spasi.'});
  try {
    const result = db.prepare('INSERT INTO categories (category_name,slug,description) VALUES (?,?,?)').run(category_name.trim(),slug,description);
    res.status(201).json(db.prepare('SELECT * FROM categories WHERE id=?').get(Number(result.lastInsertRowid)));
  } catch { res.status(409).json({message:'Nama atau slug kategori sudah digunakan'}); }
});
router.put('/:id', ...admin, (req,res) => {
  const { category_name, slug, description='' } = req.body;
  if (!category_name?.trim() || !slug?.trim() || !/^[a-z0-9-]+$/.test(slug)) return res.status(400).json({message:'Nama dan slug kategori wajib diisi. Slug harus huruf kecil dan tanpa spasi.'});
  try {
    const result = db.prepare('UPDATE categories SET category_name=?,slug=?,description=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(category_name.trim(),slug,description,Number(req.params.id));
    if (!result.changes) return res.status(404).json({message:'Kategori tidak ditemukan'});
    res.json(db.prepare('SELECT * FROM categories WHERE id=?').get(Number(req.params.id)));
  } catch { res.status(409).json({message:'Nama atau slug kategori sudah digunakan'}); }
});
router.delete('/:id', ...admin, (req,res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT id FROM categories WHERE id=?').get(id)) return res.status(404).json({message:'Kategori tidak ditemukan'});
  if (db.prepare('SELECT id FROM products WHERE category_id=? LIMIT 1').get(id)) return res.status(409).json({message:'Kategori tidak dapat dihapus karena masih memiliki produk aktif'});
  db.prepare('DELETE FROM categories WHERE id=?').run(id);
  res.json({message:'Kategori berhasil dihapus'});
});
export default router;
