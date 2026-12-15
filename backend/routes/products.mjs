import { Router } from 'express';
import { db } from '../database.mjs';
import { authenticate } from '../middleware/auth.mjs';
import { allowRoles } from '../middleware/role.mjs';
import { changeStock } from '../rules/stock.mjs';
const router = Router();
const admin = [authenticate, allowRoles('admin')];
const selectProduct = `SELECT p.*, c.category_name, c.slug AS category_slug FROM products p JOIN categories c ON c.id=p.category_id`;
const validate = (b) => {
  if (!b.product_name?.trim() || !b.slug?.trim() || !/^[a-z0-9-]+$/.test(b.slug)) return 'Nama produk wajib diisi dan slug harus huruf kecil tanpa spasi';
  if (!Number.isInteger(Number(b.distributor_price)) || Number(b.distributor_price)<0) return 'Harga distributor tidak valid';
  if (!Number.isInteger(Number(b.stock_qty)) || Number(b.stock_qty)<0) return 'Stok tidak boleh negatif';
  if (!Number.isInteger(Number(b.min_order_qty)) || Number(b.min_order_qty)<1) return 'Minimal order harus minimal 1';
  if (!db.prepare('SELECT id FROM categories WHERE id=?').get(Number(b.category_id))) return 'Kategori tidak ditemukan';
  return null;
};
router.get('/', (req,res) => {
  const q = String(req.query.q || '').trim(); const categoryId = Number(req.query.category_id || 0);
  let sql = `${selectProduct} WHERE p.is_active=1`; const params=[];
  if (q) { sql += ' AND p.product_name LIKE ?'; params.push(`%${q}%`); }
  if (categoryId) { sql += ' AND p.category_id=?'; params.push(categoryId); }
  sql += ' ORDER BY p.id'; res.json(db.prepare(sql).all(...params));
});
router.get('/manage', ...admin, (_req,res) => res.json(db.prepare(`${selectProduct} ORDER BY p.id DESC`).all()));
router.get('/:id', (req,res) => {
  const product = db.prepare(`${selectProduct} WHERE p.id=?`).get(Number(req.params.id));
  if (!product || (product.is_active !== 1 && req.user?.role !== 'admin')) return res.status(404).json({message:'Produk tidak ditemukan'});
  res.json(product);
});
router.post('/', ...admin, (req,res) => {
  const error = validate(req.body); if (error) return res.status(400).json({message:error});
  db.exec('BEGIN IMMEDIATE');
  try {
    const b=req.body;
    const result=db.prepare(`INSERT INTO products (product_name,slug,description,distributor_price,stock_qty,min_order_qty,image_url,is_active,category_id)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(b.product_name.trim(),b.slug,b.description||'',Number(b.distributor_price),Number(b.stock_qty),Number(b.min_order_qty),b.image_url||'',b.is_active===0?0:1,Number(b.category_id));
    const id=Number(result.lastInsertRowid);
    if (Number(b.stock_qty)>0) db.prepare(`INSERT INTO stock_logs (product_id,admin_id,change_type,qty_change,stock_after,notes) VALUES (?,?,?,?,?,?)`).run(id,req.user.id,'Masuk',Number(b.stock_qty),Number(b.stock_qty),'Stok awal produk');
    db.exec('COMMIT');
    res.status(201).json(db.prepare(`${selectProduct} WHERE p.id=?`).get(id));
  } catch { db.exec('ROLLBACK'); res.status(409).json({message:'Slug produk sudah digunakan'}); }
});
router.put('/:id/stock', ...admin, (req,res) => {
  try {
    const {qty_change,change_type,notes}=req.body;
    if (!['Masuk','Keluar','Penyesuaian'].includes(change_type) || !Number.isInteger(Number(qty_change)) || Number(qty_change)===0) return res.status(400).json({message:'Jenis dan jumlah perubahan stok tidak valid'});
    const change = change_type==='Keluar' ? -Math.abs(Number(qty_change)) : (change_type==='Masuk' ? Math.abs(Number(qty_change)) : Number(qty_change));
    const stock_after=changeStock({product_id:Number(req.params.id),qty_change:change,change_type,notes,admin_id:req.user.id});
    res.json({message:'Stok berhasil diperbarui',stock_qty:stock_after});
  } catch(e) { res.status(e.status||400).json({message:e.message}); }
});
router.put('/:id', ...admin, (req,res) => {
  const error=validate(req.body); if(error) return res.status(400).json({message:error});
  const id=Number(req.params.id); const old=db.prepare('SELECT * FROM products WHERE id=?').get(id);
  if(!old) return res.status(404).json({message:'Produk tidak ditemukan'});
  db.exec('BEGIN IMMEDIATE');
  try {
    const b=req.body;
    db.prepare(`UPDATE products SET product_name=?,slug=?,description=?,distributor_price=?,stock_qty=?,min_order_qty=?,image_url=?,is_active=?,category_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(b.product_name.trim(),b.slug,b.description||'',Number(b.distributor_price),Number(b.stock_qty),Number(b.min_order_qty),b.image_url||'',b.is_active===0?0:1,Number(b.category_id),id);
    const delta=Number(b.stock_qty)-old.stock_qty;
    if(delta!==0) db.prepare(`INSERT INTO stock_logs (product_id,admin_id,change_type,qty_change,stock_after,notes) VALUES (?,?,?,?,?,?)`)
      .run(id,req.user.id,'Penyesuaian',delta,Number(b.stock_qty),'Penyesuaian stok melalui formulir produk');
    db.exec('COMMIT');
    res.json(db.prepare(`${selectProduct} WHERE p.id=?`).get(id));
  } catch { db.exec('ROLLBACK'); res.status(409).json({message:'Slug produk sudah digunakan'}); }
});
router.delete('/:id', ...admin, (req,res) => {
  const id=Number(req.params.id);
  if(!db.prepare('SELECT id FROM products WHERE id=?').get(id)) return res.status(404).json({message:'Produk tidak ditemukan'});
  if(db.prepare('SELECT id FROM order_items WHERE product_id=? LIMIT 1').get(id)) return res.status(409).json({message:'Produk sudah memiliki riwayat pesanan, nonaktifkan saja'});
  db.prepare('DELETE FROM stock_logs WHERE product_id=?').run(id);
  db.prepare('DELETE FROM products WHERE id=?').run(id);
  res.json({message:'Produk berhasil dihapus'});
});
export default router;
