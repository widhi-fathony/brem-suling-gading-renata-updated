import { DatabaseSync } from 'node:sqlite';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const db = new DatabaseSync(path.join(__dirname, 'brem.db'));
db.exec('PRAGMA foreign_keys = ON;');

export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, full_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, phone_number TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin','distributor')),
      business_name TEXT, shipping_address TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY, category_name TEXT NOT NULL UNIQUE, slug TEXT NOT NULL UNIQUE,
      description TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY, product_name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
      description TEXT, distributor_price INTEGER NOT NULL CHECK (distributor_price >= 0),
      stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0), min_order_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1),
      image_url TEXT, is_active INTEGER NOT NULL DEFAULT 1,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS company_profile (
      id INTEGER PRIMARY KEY, company_name TEXT NOT NULL, about_text TEXT, shopee_url TEXT,
      contact_phone TEXT, seo_title TEXT, seo_description TEXT, seo_keywords TEXT,
      updated_by INTEGER REFERENCES users(id), updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY, order_code TEXT NOT NULL UNIQUE,
      distributor_id INTEGER NOT NULL REFERENCES users(id), shipping_address TEXT NOT NULL,
      order_status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi'
        CHECK (order_status IN ('Menunggu Konfirmasi','Diproses','Dikemas','Dikirim','Selesai','Dibatalkan')),
      payment_status TEXT NOT NULL DEFAULT 'Belum Dibayar' CHECK (payment_status IN ('Belum Dibayar','Lunas')),
      courier_name TEXT, tracking_number TEXT, total_amount INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
      product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price INTEGER NOT NULL, subtotal INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS stock_logs (
      id INTEGER PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id),
      admin_id INTEGER REFERENCES users(id),
      change_type TEXT NOT NULL CHECK (change_type IN ('Masuk','Keluar','Penyesuaian','Pesanan','Pembatalan')),
      qty_change INTEGER NOT NULL, stock_after INTEGER NOT NULL CHECK (stock_after >= 0),
      notes TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS shipment_tracking (
      id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
      tracking_status TEXT NOT NULL, status_note TEXT, courier_name TEXT, tracking_number TEXT,
      updated_by INTEGER REFERENCES users(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const count = (table) => db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get().total;
  if (count('categories') === 0) {
    db.prepare('INSERT INTO categories (category_name, slug, description) VALUES (?, ?, ?)')
      .run('Brem Original', 'brem-original', 'Brem padat original khas Madiun.');
  }

  if (count('users') === 0) {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@bremsuling.id';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123!';
    db.prepare(`INSERT INTO users (full_name,email,password_hash,phone_number,role,business_name,shipping_address)
      VALUES (?,?,?,?,?,?,?)`).run('Administrator', adminEmail, bcrypt.hashSync(adminPassword, 10), '081234567890', 'admin', 'Brem Suling Gading Renata', 'Mejayan, Kabupaten Madiun');
    const demoHash = bcrypt.hashSync('Distributor123!', 10);
    const addDistributor = db.prepare(`INSERT INTO users (full_name,email,password_hash,phone_number,role,business_name,shipping_address)
      VALUES (?,?,?,?,?,?,?)`);
    addDistributor.run('Budi Santoso','budi@demo.id',demoHash,'081234567801','distributor','Toko Oleh-Oleh Nganjuk','Nganjuk, Jawa Timur');
    addDistributor.run('Siti Aminah','siti@demo.id',demoHash,'081234567802','distributor','Galeri Oleh-Oleh Blitar','Blitar, Jawa Timur');
  }

  if (count('company_profile') === 0) {
    db.prepare(`INSERT INTO company_profile (company_name,about_text,shopee_url,contact_phone,seo_title,seo_description,seo_keywords)
      VALUES (?,?,?,?,?,?,?)`).run(
      'Brem Suling Gading Renata',
      'Brem Suling Gading Renata merupakan UMKM produsen brem padat khas Madiun yang berdiri sejak 2006 dan berlokasi di Mejayan, Kabupaten Madiun. Dengan menjaga cita rasa original dan proses produksi yang konsisten, kami menghadirkan oleh-oleh khas Madiun untuk pelanggan dan mitra distributor.',
      'https://shopee.co.id/bremsulinggading_renata#product_list', '6281234567890', 'Brem Suling Gading Renata | Brem Original Madiun',
      'Brem padat original khas Madiun sejak 2006. Melayani pemesanan grosir untuk distributor dan pembelian eceran melalui Shopee.',
      'brem madiun, brem suling gading, oleh-oleh madiun'
    );
  }

  // Perbarui tautan Shopee lama ke toko resmi yang diberikan pemilik.
  db.prepare(`UPDATE company_profile SET shopee_url = ? WHERE shopee_url IS NULL OR shopee_url = 'https://shopee.co.id/'`).run('https://shopee.co.id/bremsulinggading_renata#product_list');

  if (count('products') === 0) {
    const categoryId = db.prepare('SELECT id FROM categories WHERE slug = ?').get('brem-original').id;
    const insert = db.prepare(`INSERT INTO products
      (product_name,slug,description,distributor_price,stock_qty,min_order_qty,image_url,is_active,category_id)
      VALUES (?,?,?,?,?,?,?,?,?)`);
    insert.run('Brem Original — Kemasan Kecil','brem-original-kecil','Brem padat original khas Madiun dalam kemasan kecil. Cocok untuk oleh-oleh.',18000,120,10,'/img/Brem%20suling%20gading%20hijau.png',1,categoryId);
    insert.run('Brem Original — Kemasan Sedang','brem-original-sedang','Kemasan sedang brem original dengan rasa khas yang ringan dan legit.',32000,75,5,'/img/Brem%20suling%20gading%20merah.png',1,categoryId);
    insert.run('Brem Original — Kemasan Besar','brem-original-besar','Kemasan besar untuk kebutuhan stok toko dan penjualan kembali.',58000,34,3,'/img/Brem%20suling%20gading%20ungu.png',1,categoryId);
  }

  // Isi gambar produk demo yang sebelumnya masih kosong.
  db.prepare(`UPDATE products SET image_url = CASE slug WHEN 'brem-original-kecil' THEN '/img/Brem%20suling%20gading%20hijau.png' WHEN 'brem-original-sedang' THEN '/img/Brem%20suling%20gading%20merah.png' WHEN 'brem-original-besar' THEN '/img/Brem%20suling%20gading%20ungu.png' ELSE image_url END WHERE image_url IS NULL OR image_url = ''`).run();

  if (count('orders') === 0) {
    const distributor = db.prepare("SELECT id FROM users WHERE role='distributor' ORDER BY id LIMIT 1").get();
    const product = db.prepare('SELECT id, distributor_price FROM products ORDER BY id LIMIT 1').get();
    if (distributor && product) {
      const addOrder = db.prepare(`INSERT INTO orders (order_code,distributor_id,shipping_address,order_status,total_amount)
        VALUES (?,?,?,?,?)`);
      const one = addOrder.run('BRM-DEMO-2026-001', distributor.id, 'Nganjuk, Jawa Timur', 'Diproses', product.distributor_price * 10);
      db.prepare('INSERT INTO order_items (order_id,product_id,quantity,unit_price,subtotal) VALUES (?,?,?,?,?)')
        .run(one.lastInsertRowid, product.id, 10, product.distributor_price, product.distributor_price * 10);
      db.prepare(`INSERT INTO shipment_tracking (order_id,tracking_status,status_note) VALUES (?,?,?)`)
        .run(one.lastInsertRowid, 'Diproses', 'Pesanan demo sedang diproses.');
      const two = addOrder.run('BRM-DEMO-2026-002', distributor.id, 'Nganjuk, Jawa Timur', 'Dikirim', product.distributor_price * 10);
      db.prepare('INSERT INTO order_items (order_id,product_id,quantity,unit_price,subtotal) VALUES (?,?,?,?,?)')
        .run(two.lastInsertRowid, product.id, 10, product.distributor_price, product.distributor_price * 10);
      db.prepare(`UPDATE orders SET courier_name=?, tracking_number=? WHERE id=?`).run('JNE', 'JD000000DEMO', two.lastInsertRowid);
      const addTracking = db.prepare(`INSERT INTO shipment_tracking (order_id,tracking_status,status_note,courier_name,tracking_number)
        VALUES (?,?,?,?,?)`);
      addTracking.run(two.lastInsertRowid, 'Menunggu Konfirmasi', 'Pesanan diterima sistem.', null, null);
      addTracking.run(two.lastInsertRowid, 'Diproses', 'Pesanan dikonfirmasi oleh admin.', null, null);
      addTracking.run(two.lastInsertRowid, 'Dikemas', 'Pesanan selesai dikemas.', null, null);
      addTracking.run(two.lastInsertRowid, 'Dikirim', 'Pesanan diserahkan kepada kurir.', 'JNE', 'JD000000DEMO');
    }
  }
}
