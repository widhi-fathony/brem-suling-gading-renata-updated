import { db } from '../database.mjs';

export function changeStock({ product_id, qty_change, change_type, notes = '', admin_id = null }) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const product = db.prepare('SELECT id, stock_qty FROM products WHERE id = ?').get(product_id);
    if (!product) throw Object.assign(new Error('Produk tidak ditemukan'), { status: 404 });
    const change = Number(qty_change);
    if (!Number.isInteger(change) || product.stock_qty + change < 0) {
      throw Object.assign(new Error('Stok tidak boleh negatif'), { status: 400 });
    }
    const stock_after = product.stock_qty + change;
    // Perubahan stok dan log disimpan bersama agar tidak ada persediaan tanpa riwayat.
    db.prepare('UPDATE products SET stock_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(stock_after, product_id);
    db.prepare(`INSERT INTO stock_logs (product_id,admin_id,change_type,qty_change,stock_after,notes)
      VALUES (?,?,?,?,?,?)`).run(product_id, admin_id, change_type, change, stock_after, notes);
    db.exec('COMMIT');
    return stock_after;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
