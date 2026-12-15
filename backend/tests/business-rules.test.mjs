import test from 'node:test';
import assert from 'node:assert/strict';
import { initializeDatabase, db } from '../database.mjs';
import { createOrder, updateOrderStatus, cancelOrder } from '../rules/orders.mjs';
import { changeStock } from '../rules/stock.mjs';

initializeDatabase();
const distributor=db.prepare("SELECT id FROM users WHERE role='distributor' LIMIT 1").get().id;
const product=db.prepare('SELECT * FROM products ORDER BY id LIMIT 1').get();

test('BR-07: stok tidak boleh negatif',()=>{
  assert.throws(()=>changeStock({product_id:product.id,qty_change:-(product.stock_qty+999),change_type:'Keluar'}),/Stok tidak boleh negatif/);
});
test('BR-09: kuantitas di bawah minimum dan di atas stok ditolak',()=>{
  assert.throws(()=>createOrder(distributor,'Alamat demo',[{product_id:product.id,quantity:1}]),/Kuantitas kurang dari batas minimal/);
  assert.throws(()=>createOrder(distributor,'Alamat demo',[{product_id:product.id,quantity:product.stock_qty+100}]),/Kuantitas melebihi stok tersedia/);
});
test('BR-12/13: pesanan mengurangi stok dan pembatalan mengembalikannya',()=>{
  const before=db.prepare('SELECT stock_qty FROM products WHERE id=?').get(product.id).stock_qty;
  const created=createOrder(distributor,'Alamat demo',[{product_id:product.id,quantity:product.min_order_qty}]);
  const afterCreate=db.prepare('SELECT stock_qty FROM products WHERE id=?').get(product.id).stock_qty;
  assert.equal(afterCreate,before-product.min_order_qty);
  cancelOrder(created.id,distributor,false);
  const afterCancel=db.prepare('SELECT stock_qty FROM products WHERE id=?').get(product.id).stock_qty;
  assert.equal(afterCancel,before);
});
test('BR-13/14: status harus berurutan dan pengiriman wajib memiliki kurir dan resi',()=>{
  const created=createOrder(distributor,'Alamat demo',[{product_id:product.id,quantity:product.min_order_qty}]);
  assert.throws(()=>updateOrderStatus(created.id,{order_status:'Dikemas'},1),/Urutan status pengiriman tidak valid/);
  updateOrderStatus(created.id,{order_status:'Diproses'},1);
  updateOrderStatus(created.id,{order_status:'Dikemas'},1);
  assert.throws(()=>updateOrderStatus(created.id,{order_status:'Dikirim'},1),/Nama kurir dan nomor resi wajib diisi/);
  updateOrderStatus(created.id,{order_status:'Dikirim',courier_name:'JNE',tracking_number:'TEST123'},1);
  // Pulihkan stok dan bersihkan data uji tanpa melanggar aturan pembatalan setelah Dikirim.
  db.exec('BEGIN IMMEDIATE');
  try {
    const current=db.prepare('SELECT stock_qty FROM products WHERE id=?').get(product.id).stock_qty;
    db.prepare('UPDATE products SET stock_qty=? WHERE id=?').run(current+product.min_order_qty,product.id);
    db.prepare('DELETE FROM shipment_tracking WHERE order_id=?').run(created.id);
    db.prepare('DELETE FROM order_items WHERE order_id=?').run(created.id);
    db.prepare('DELETE FROM stock_logs WHERE notes=?').run(`Pengurangan stok untuk ${created.order_code}`);
    db.prepare('DELETE FROM orders WHERE id=?').run(created.id);
    db.exec('COMMIT');
  } catch(error) { db.exec('ROLLBACK'); throw error; }
});
