import { db } from '../database.mjs';
import { randomBytes } from 'node:crypto';

const statuses = ['Menunggu Konfirmasi', 'Diproses', 'Dikemas', 'Dikirim', 'Selesai'];
const makeCode = () => `BRM-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${randomBytes(3).toString('hex').toUpperCase()}`;

export function createOrder(distributor_id, shipping_address, items) {
  if (!Array.isArray(items) || items.length === 0) throw Object.assign(new Error('Pesanan minimal memiliki satu item'), { status: 400 });
  if (!shipping_address?.trim()) throw Object.assign(new Error('Alamat pengiriman wajib diisi'), { status: 400 });
  db.exec('BEGIN IMMEDIATE');
  try {
    let total_amount = 0;
    const normalized = [];
    const requested = new Map();
    // Gabungkan produk duplikat agar validasi stok menghitung total kuantitas sesungguhnya.
    for (const item of items) {
      const product_id = Number(item.product_id);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(product_id) || !Number.isInteger(quantity) || quantity <= 0) {
        throw Object.assign(new Error('Kuantitas pesanan tidak valid'), { status: 400 });
      }
      requested.set(product_id, (requested.get(product_id) || 0) + quantity);
    }
    for (const [product_id, quantity] of requested) {
      const product = db.prepare('SELECT id, product_name, distributor_price, stock_qty, min_order_qty, is_active FROM products WHERE id = ?').get(product_id);
      if (!product || product.is_active !== 1) throw Object.assign(new Error('Produk tidak tersedia'), { status: 400 });
      // Validasi minimal order grosir dilakukan ulang di backend.
      if (quantity < product.min_order_qty) throw Object.assign(new Error('Kuantitas kurang dari batas minimal pemesanan grosir'), { status: 400 });
      // Validasi stok dilakukan dalam transaksi agar tidak terjadi overselling.
      if (quantity > product.stock_qty) throw Object.assign(new Error('Kuantitas melebihi stok tersedia'), { status: 400 });
      const subtotal = quantity * product.distributor_price;
      total_amount += subtotal;
      normalized.push({ ...product, quantity, subtotal });
    }
    const order_code = makeCode();
    const order = db.prepare(`INSERT INTO orders (order_code,distributor_id,shipping_address,total_amount)
      VALUES (?,?,?,?)`).run(order_code, distributor_id, shipping_address.trim(), total_amount);
    const order_id = Number(order.lastInsertRowid);
    for (const item of normalized) {
      db.prepare(`INSERT INTO order_items (order_id,product_id,quantity,unit_price,subtotal) VALUES (?,?,?,?,?)`)
        .run(order_id, item.id, item.quantity, item.distributor_price, item.subtotal);
      const stock_after = item.stock_qty - item.quantity;
      db.prepare('UPDATE products SET stock_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(stock_after, item.id);
      db.prepare(`INSERT INTO stock_logs (product_id,change_type,qty_change,stock_after,notes)
        VALUES (?,?,?,?,?)`).run(item.id, 'Pesanan', -item.quantity, stock_after, `Pengurangan stok untuk ${order_code}`);
    }
    db.prepare(`INSERT INTO shipment_tracking (order_id,tracking_status,status_note) VALUES (?,?,?)`)
      .run(order_id, 'Menunggu Konfirmasi', 'Pesanan berhasil dibuat dan menunggu konfirmasi admin.');
    db.exec('COMMIT');
    return { id: order_id, order_code, total_amount };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function cancelOrder(order_id, actor_id, isAdmin = false) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
    if (!order) throw Object.assign(new Error('Pesanan tidak ditemukan'), { status: 404 });
    if (!isAdmin && order.distributor_id !== actor_id) throw Object.assign(new Error('Pesanan tidak ditemukan'), { status: 404 });
    if (!['Menunggu Konfirmasi','Diproses','Dikemas'].includes(order.order_status)) {
      throw Object.assign(new Error('Pesanan tidak dapat dibatalkan pada status ini'), { status: 400 });
    }
    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order_id);
    for (const item of items) {
      const product = db.prepare('SELECT stock_qty FROM products WHERE id = ?').get(item.product_id);
      if (product) {
        const stock_after = product.stock_qty + item.quantity;
        db.prepare('UPDATE products SET stock_qty = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(stock_after, item.product_id);
        db.prepare(`INSERT INTO stock_logs (product_id,admin_id,change_type,qty_change,stock_after,notes)
          VALUES (?,?,?,?,?,?)`).run(item.product_id, isAdmin ? actor_id : null, 'Pembatalan', item.quantity, stock_after, `Pengembalian stok untuk ${order.order_code}`);
      }
    }
    db.prepare(`UPDATE orders SET order_status='Dibatalkan', updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(order_id);
    db.prepare(`INSERT INTO shipment_tracking (order_id,tracking_status,status_note,updated_by) VALUES (?,?,?,?)`)
      .run(order_id, 'Dibatalkan', 'Pesanan dibatalkan dan stok dikembalikan.', isAdmin ? actor_id : null);
    db.exec('COMMIT');
    return { message: 'Pesanan berhasil dibatalkan' };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function updateOrderStatus(order_id, body, admin_id) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(order_id);
  if (!order) throw Object.assign(new Error('Pesanan tidak ditemukan'), { status: 404 });
  const next = body.order_status;
  const currentIndex = statuses.indexOf(order.order_status);
  const nextIndex = statuses.indexOf(next);
  if (next === 'Dibatalkan') return cancelOrder(order_id, admin_id, true);
  if (currentIndex < 0 || nextIndex !== currentIndex + 1) {
    throw Object.assign(new Error('Urutan status pengiriman tidak valid'), { status: 400 });
  }
  if (next === 'Dikirim' && (!body.courier_name?.trim() || !body.tracking_number?.trim())) {
    throw Object.assign(new Error('Nama kurir dan nomor resi wajib diisi saat status Dikirim'), { status: 400 });
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const courier = next === 'Dikirim' ? body.courier_name.trim() : order.courier_name;
    const tracking = next === 'Dikirim' ? body.tracking_number.trim() : order.tracking_number;
    db.prepare(`UPDATE orders SET order_status=?,courier_name=?,tracking_number=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(next, courier, tracking, order_id);
    db.prepare(`INSERT INTO shipment_tracking (order_id,tracking_status,status_note,courier_name,tracking_number,updated_by)
      VALUES (?,?,?,?,?,?)`).run(order_id, next, body.status_note?.trim() || `Status pesanan diperbarui menjadi ${next}.`, courier, tracking, admin_id);
    db.exec('COMMIT');
    return { message: `Status pesanan diperbarui menjadi ${next}` };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
