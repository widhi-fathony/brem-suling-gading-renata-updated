# PROMPT BUILD WEBSITE v3: UMKM Brem Suling Gading Renata

Salin seluruh isi di bawah garis pemisah ke AI coding assistant. Untuk hasil terbaik, simpan juga bagian ini sebagai berkas `CLAUDE.md` (atau aturan proyek di Cursor) di root repositori agar AI membacanya di setiap sesi.

---

## 1. Peran dan Konteks

Kamu adalah senior full-stack engineer yang membantu tim proyek akhir beranggotakan 5 mahasiswa. Bangun aplikasi web untuk UMKM **Brem Suling Gading Renata**, brem padat khas Madiun yang berdiri sejak 2006 dan memiliki satu varian rasa, yaitu original.

Aplikasi terdiri dari tiga bagian yang saling terhubung:
- **Halaman publik** untuk pengunjung tanpa login
- **Halaman distributor** untuk mitra pembeli grosir setelah login
- **Halaman admin** untuk pemilik UMKM mengelola seluruh website

Inti aplikasi adalah satu alur bisnis: **pemesanan grosir oleh distributor**, dari memilih produk hingga pesanan selesai dengan stok yang ikut berubah.

Setiap anggota tim harus bisa menjelaskan dan mengubah kode yang ia kerjakan. Tulis kode yang sederhana, konsisten, dan terbagi dalam berkas-berkas kecil.

Seluruh antarmuka dalam Bahasa Indonesia. Nama tabel, kolom, dan endpoint mengikuti spesifikasi ini persis.

## 2. Stack Wajib (tidak boleh diganti)

- **Frontend**: React dengan Vite, file `.jsx`, JavaScript (bukan TypeScript). Routing dengan `react-router-dom`. Pengambilan data dengan `fetch`. Styling dengan CSS biasa di `src/styles.css` memakai CSS variables. Berjalan di **port 5173**.
- **Backend**: Node.js dengan Express, file ESM `.mjs`. Endpoint menggunakan GET, POST, PUT, dan DELETE dengan respons JSON. Berjalan di **port 3000**. Aktifkan CORS untuk `http://localhost:5173`.
- **Database**: SQLite dengan modul bawaan `node:sqlite` (`DatabaseSync`, `db.exec()`, `db.prepare()` dengan placeholder `?`). Aktifkan `PRAGMA foreign_keys = ON`. Berkas database `backend/brem.db`.
- **Autentikasi**: `bcryptjs` untuk hash password dan `jsonwebtoken` untuk token. Token disimpan di `localStorage` dan dikirim lewat header `Authorization: Bearer <token>`.
- **Dilarang**: Next.js, NestJS, Prisma, Sequelize, PostgreSQL, MySQL, TypeScript, Laravel, dan platform siap pakai (WordPress, Odoo, Wix, Google Sites).

## 3. Struktur Repositori

```
backend/
  package.json
  database.mjs        <- CREATE TABLE, CHECK, FOREIGN KEY, data awal
  server.mjs          <- inisialisasi Express, CORS, dan mount router
  routes/             <- auth, products, categories, orders, tracking, admin, profile
  middleware/         <- auth.mjs (verifikasi token), role.mjs (cek role)
  rules/              <- aturan bisnis (stok, pesanan, status), dipisah dari route
  brem.db             <- dibuat otomatis saat pertama dijalankan
frontend/
  index.html
  package.json
  src/
    main.jsx
    App.jsx           <- routing dan layout
    api.js            <- seluruh pemanggilan fetch dalam satu berkas
    styles.css
    context/          <- AuthContext, CartContext
    components/       <- Navbar, Footer, ProductCard, StatusBadge, Timeline, Modal, Toast
    pages/
      public/         <- Beranda, Katalog, DetailProduk, LacakPesanan, TentangKontak
      auth/           <- Masuk, Daftar
      distributor/    <- Dashboard, Keranjang, Checkout, RiwayatPesanan, DetailPesanan
      admin/          <- Dashboard, Produk, Kategori, Stok, Pesanan, DetailPesanan, Profil
README.md
```

Aturan `database.mjs`: gunakan `CREATE TABLE IF NOT EXISTS`. Isi data awal hanya jika tabel masih kosong, agar data tidak dobel saat server dinyalakan ulang.

Aturan bisnis hanya ditegakkan di backend (folder `rules/`). Frontend boleh menampilkan pesan, tetapi bukan satu-satunya pengecekan.

## 4. Halaman Publik (tanpa login)

### 4.1 Beranda (`/`)
- **Hero banner** dengan identitas brand: headline serif besar, subjudul singkat, dan dua tombol ("Lihat Katalog" dan "Hubungi Kami"). Di sisi kanan tampil foto produk dari `image_url`, atau placeholder bila kosong.
- **Profil singkat UMKM**: satu paragraf dari `company_profile.about_text`.
- **Strip statistik**: tahun berdiri (2006), kapasitas produksi (sekitar 2.000 bungkus per sekali proses), dan jumlah kota distribusi (4).
- **Produk unggulan**: tiga produk aktif teratas dengan tombol menuju detail.
- **Tombol menuju katalog** di beberapa tempat.
- **Kontak dan informasi perusahaan** singkat di bagian bawah.

### 4.2 Katalog Produk (`/katalog`)
- Menampilkan seluruh produk dengan `is_active = 1`.
- **Filter berdasarkan kategori** lewat chip atau tab.
- **Search produk** berdasarkan nama, dengan debounce 300 ms.
- Setiap kartu menampilkan nama, gambar, kategori, **stok**, dan **harga grosir** (`distributor_price`) beserta `min_order_qty`. Sesuai spesifikasi, harga grosir tampil untuk publik, tetapi pemesanan hanya bisa dilakukan oleh distributor.
- **Label stok**: "Tersedia" bila stok lebih dari 10, "Stok Menipis" bila stok 1 sampai 10, dan "Stok Habis" bila stok 0. Produk stok habis tidak bisa dipesan.
- Tombol **"Beli Eceran di Shopee"** mengarah ke `shopee_url`.

### 4.3 Detail Produk (`/produk/:id`)
- Nama, gambar, kategori, deskripsi, stok, harga grosir, dan minimal order.
- Tombol "Masuk untuk Memesan" bila belum login, atau "Tambah ke Keranjang" bila login sebagai distributor.
- Tombol "Beli Eceran di Shopee".

### 4.4 Lacak Pesanan (`/lacak`)
- Input **kode pesanan** (`order_code`). Kode dapat dikirim lewat query `?kode=`.
- Menampilkan **status pesanan** saat ini.
- Menampilkan **informasi kurir dan nomor resi** bila sudah dikirim.
- **Timeline proses pengiriman** vertikal dari tabel `shipment_tracking`, berisi status, keterangan, dan waktu.
- Halaman ini tidak menampilkan nama, alamat, atau total pembayaran.

### 4.5 Tentang Kami dan Kontak (`/tentang`)
- Sejarah dan profil perusahaan dari `company_profile`.
- Informasi produk.
- Tombol **"Chat WhatsApp"** dengan tautan `https://wa.me/<nomor>` dari `contact_phone`.
- Tombol **"Beli Eceran di Shopee"**.

## 5. Autentikasi (Masuk dan Daftar)

- **Daftar** (`/daftar`): hanya untuk distributor. Isian: nama lengkap, email, password, nomor telepon, nama usaha, dan alamat pengiriman. Email harus unik. Jika sudah terdaftar, tampilkan 409 "Email sudah terdaftar".
- **Masuk** (`/masuk`): email dan password. Setelah login, distributor diarahkan ke `/distributor` dan admin ke `/admin`.
- **Keluar**: menghapus token dari `localStorage`.
- Akun admin dibuat lewat seed dengan email dan password dari `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- Password tidak pernah dikembalikan di respons API.
- Batasi percobaan login dengan rate limit sederhana (misalnya 10 kali per 15 menit).
- Halaman distributor dapat diakses role `distributor` dan `admin`. Halaman admin hanya untuk `admin`. Akses yang tidak sesuai mengembalikan 403.

## 6. Halaman Distributor (setelah login)

### 6.1 Keranjang dan Pemesanan Grosir (`/keranjang`, `/checkout`)
- Tambah produk ke keranjang dari katalog atau detail produk.
- Ubah kuantitas, hapus item, dan kosongkan keranjang.
- **Validasi minimal order**: kuantitas tidak boleh kurang dari `min_order_qty`.
- **Validasi stok tersedia**: kuantitas tidak boleh melebihi `stock_qty`. Pengecekan ini dilakukan di frontend untuk pengalaman pengguna dan wajib diulang di backend.
- **Subtotal** per item dan **total pesanan** dihitung otomatis.
- Keranjang disimpan di `localStorage` agar tidak hilang saat halaman dimuat ulang.
- **Checkout**: isi alamat pengiriman (default dari profil), lalu kirim pesanan. Backend membuat `order_code` unik, menyalin `unit_price` dari `distributor_price`, mengurangi stok, dan menampilkan halaman konfirmasi dengan kode pesanan.

### 6.2 Dashboard Distributor (`/distributor`)
- Ringkasan: jumlah pesanan, pesanan aktif, dan pesanan selesai.
- Riwayat transaksi milik distributor yang sedang login.

### 6.3 Riwayat dan Detail Pesanan (`/distributor/pesanan`, `/distributor/pesanan/:id`)
- Tabel riwayat transaksi dengan kode pesanan, tanggal, total, dan status.
- Detail pesanan: daftar item, kuantitas, harga satuan, subtotal, total, alamat pengiriman.
- **Status pesanan** dengan badge berwarna.
- **Pelacakan pengiriman** dengan timeline dan informasi kurir serta nomor resi.
- **Tombol Batalkan Pesanan** hanya muncul bila status masih Menunggu Konfirmasi, Diproses, atau Dikemas. Pembatalan mengembalikan stok dan dicatat di `stock_logs`.

## 7. Halaman Admin (dashboard pengelola)

Gunakan layout dengan sidebar. Sidebar berwarna cokelat tua dengan teks krem dan aksen kuning.

### 7.1 Dashboard Admin (`/admin`)
- **Kartu ringkasan**: jumlah produk aktif, jumlah pesanan, pesanan menunggu konfirmasi, dan produk stok menipis.
- **Daftar stok menipis** (stok 10 atau kurang), dengan tautan ke halaman stok.
- **Ringkasan transaksi**: total penjualan bulan berjalan dan grafik batang sederhana untuk 7 hari terakhir. Grafik boleh dibuat dengan CSS atau Recharts.
- Data diambil dari satu endpoint `GET /api/admin/dashboard`.

### 7.2 Manajemen Produk (`/admin/produk`), CRUD
- **Create**: tambah produk dengan nama, slug, deskripsi, kategori, harga distributor, stok awal, minimal order, URL gambar, dan status aktif.
- **Read**: tabel produk dengan pencarian, filter kategori, dan status aktif.
- **Update**: ubah semua field di atas.
- **Delete**: hapus produk. Bila produk sudah pernah dipesan, sistem menolak dengan 409 "Produk sudah memiliki riwayat pesanan, nonaktifkan saja", dan admin diarahkan untuk menonaktifkan produk.
- **Atur harga distributor** dan **atur stok serta minimal order** langsung dari form produk.
- Form memvalidasi isian di frontend. Backend tetap memvalidasi dan mengembalikan pesan error yang jelas.

### 7.3 Manajemen Kategori (`/admin/kategori`)
- CRUD kategori: nama kategori, slug, dan deskripsi.
- Kategori yang masih dipakai produk tidak boleh dihapus. Respons 409: "Kategori tidak dapat dihapus karena masih memiliki produk aktif".

### 7.4 Manajemen Stok (`/admin/stok`)
- **Update stok** per produk: masukkan perubahan (tambah atau kurangi), jenis perubahan (Masuk, Keluar, atau Penyesuaian), dan catatan. Stok hasil akhir tidak boleh negatif.
- **Peringatan stok menipis** dengan badge dan daftar produk.
- **Riwayat perubahan stok** (`stock_logs`) dengan filter per produk dan tanggal.
- Perubahan stok langsung terlihat di katalog. Gunakan polling `fetch` setiap 10 detik pada halaman katalog dan dashboard.

### 7.5 Manajemen Pesanan (`/admin/pesanan`, `/admin/pesanan/:id`)
- **Melihat seluruh pesanan** dengan filter status dan pencarian kode pesanan.
- **Konfirmasi pesanan**: pesanan Menunggu Konfirmasi diubah menjadi Diproses.
- **Ubah status** sesuai urutan: Menunggu Konfirmasi, Diproses, Dikemas, Dikirim, Selesai. Lompatan status ditolak dengan 400 "Urutan status pengiriman tidak valid".
- **Proses dan kemas pesanan**: ubah status menjadi Dikemas.
- **Atur kurir dan nomor resi**: wajib diisi saat status diubah menjadi Dikirim. Bila kosong, sistem menolak dengan 400 "Nama kurir dan nomor resi wajib diisi saat status Dikirim".
- **Kelola pembatalan**: admin dapat membatalkan pesanan sebelum status Dikirim. Stok dikembalikan dan dicatat di `stock_logs`.
- Setiap perubahan status menambah satu baris ke `shipment_tracking` sebagai timeline.

### 7.6 Profil Perusahaan dan SEO (`/admin/profil`)
- Ubah nama perusahaan, deskripsi (`about_text`), nomor kontak WhatsApp, dan tautan Shopee.
- Atur **SEO title**, **SEO description**, dan **SEO keywords**.
- Halaman publik membaca nilai ini untuk tag `<title>` dan `<meta name="description">`. Gunakan hook sederhana, misalnya `useDocumentMeta`.

## 8. Skema Database (SQLite)

Uang disimpan sebagai `INTEGER` dalam rupiah. Waktu disimpan sebagai `TEXT` dengan `DEFAULT CURRENT_TIMESTAMP`.

**users**
- `id INTEGER PRIMARY KEY`
- `full_name TEXT NOT NULL`
- `email TEXT NOT NULL UNIQUE`
- `password_hash TEXT NOT NULL`
- `phone_number TEXT NOT NULL`
- `role TEXT NOT NULL CHECK (role IN ('admin','distributor'))`
- `business_name TEXT`
- `shipping_address TEXT`
- `created_at TEXT DEFAULT CURRENT_TIMESTAMP`
- `updated_at TEXT DEFAULT CURRENT_TIMESTAMP`

**categories**
- `id INTEGER PRIMARY KEY`
- `category_name TEXT NOT NULL UNIQUE`
- `slug TEXT NOT NULL UNIQUE`
- `description TEXT`
- `created_at`, `updated_at`

**products**
- `id INTEGER PRIMARY KEY`
- `product_name TEXT NOT NULL`
- `slug TEXT NOT NULL UNIQUE`
- `description TEXT`
- `distributor_price INTEGER NOT NULL CHECK (distributor_price >= 0)`
- `stock_qty INTEGER NOT NULL CHECK (stock_qty >= 0)`
- `min_order_qty INTEGER NOT NULL DEFAULT 1 CHECK (min_order_qty >= 1)`
- `image_url TEXT`
- `is_active INTEGER NOT NULL DEFAULT 1`
- `category_id INTEGER NOT NULL REFERENCES categories(id)`
- `created_at`, `updated_at`

**company_profile** (satu baris)
- `id INTEGER PRIMARY KEY`
- `company_name TEXT NOT NULL`
- `about_text TEXT`
- `shopee_url TEXT`
- `contact_phone TEXT`
- `seo_title TEXT`, `seo_description TEXT`, `seo_keywords TEXT`
- `updated_by INTEGER REFERENCES users(id)`
- `updated_at`

**orders**
- `id INTEGER PRIMARY KEY`
- `order_code TEXT NOT NULL UNIQUE`
- `distributor_id INTEGER NOT NULL REFERENCES users(id)`
- `shipping_address TEXT NOT NULL`
- `order_status TEXT NOT NULL DEFAULT 'Menunggu Konfirmasi' CHECK (order_status IN ('Menunggu Konfirmasi','Diproses','Dikemas','Dikirim','Selesai','Dibatalkan'))`
- `payment_status TEXT NOT NULL DEFAULT 'Belum Dibayar' CHECK (payment_status IN ('Belum Dibayar','Lunas'))`
- `courier_name TEXT`
- `tracking_number TEXT`
- `total_amount INTEGER NOT NULL`
- `created_at`, `updated_at`

**order_items**
- `id INTEGER PRIMARY KEY`
- `order_id INTEGER NOT NULL REFERENCES orders(id)`
- `product_id INTEGER NOT NULL REFERENCES products(id)`
- `quantity INTEGER NOT NULL CHECK (quantity > 0)`
- `unit_price INTEGER NOT NULL`
- `subtotal INTEGER NOT NULL`

**stock_logs**
- `id INTEGER PRIMARY KEY`
- `product_id INTEGER NOT NULL REFERENCES products(id)`
- `admin_id INTEGER REFERENCES users(id)`
- `change_type TEXT NOT NULL CHECK (change_type IN ('Masuk','Keluar','Penyesuaian','Pesanan','Pembatalan'))`
- `qty_change INTEGER NOT NULL`
- `stock_after INTEGER NOT NULL CHECK (stock_after >= 0)`
- `notes TEXT`
- `created_at`

**shipment_tracking**
- `id INTEGER PRIMARY KEY`
- `order_id INTEGER NOT NULL REFERENCES orders(id)`
- `tracking_status TEXT NOT NULL`
- `status_note TEXT`
- `courier_name TEXT`
- `tracking_number TEXT`
- `updated_by INTEGER REFERENCES users(id)`
- `created_at`

Relasi wajib: `products.category_id` ke `categories.id`, `orders.distributor_id` ke `users.id`, `order_items` ke `orders` dan `products`, `stock_logs` ke `products` dan `users`, `shipment_tracking` ke `orders`, serta `company_profile.updated_by` ke `users.id`.

Pada ERD, gambarkan tabel, primary key, foreign key, dan kardinalitas 1:N. Ini termasuk luaran ERD untuk cek lingkup.

## 9. Aturan Bisnis

Setiap aturan di bawah wajib ditolak oleh backend dengan pesan error yang persis.

- **BR-01 Akses**: publik hanya membaca profil, katalog, dan pelacakan. Distributor dan admin wajib login.
- **BR-02 Dasbor**: hanya admin yang mengelola produk, kategori, stok, pesanan, profil, dan SEO.
- **BR-03 Email unik**: email akun tidak boleh sama. Respons 409 "Email sudah terdaftar".
- **BR-04 Slug unik**: slug produk dan kategori unik, huruf kecil, tanpa spasi.
- **BR-05 Jalur penjualan**: pemesanan di website hanya untuk distributor. Pembeli eceran diarahkan ke Shopee.
- **BR-06 Kategori dan produk**: setiap produk memiliki satu kategori. Kategori yang masih dipakai tidak boleh dihapus. Produk nonaktif tidak tampil di katalog, dan riwayat transaksinya tetap tersimpan.
- **BR-07 Stok tidak negatif**: respons 400 "Stok tidak boleh negatif". Stok 0 berlabel "Stok Habis" dan tidak bisa dipesan.
- **BR-08 Pencatatan stok**: setiap perubahan stok dicatat di `stock_logs` dengan `stock_after`.
- **BR-09 Minimal dan maksimal order**: respons 400 "Kuantitas kurang dari batas minimal pemesanan grosir" atau "Kuantitas melebihi stok tersedia".
- **BR-10 Item pesanan**: pesanan minimal memiliki satu item. `unit_price` disalin dari `distributor_price` saat pesanan dibuat.
- **BR-11 Perhitungan**: `subtotal = quantity * unit_price`, `total_amount` adalah jumlah subtotal, dan `order_code` unik.
- **BR-12 Pengaruh pesanan ke stok**: pesanan yang dibuat mengurangi stok dalam satu transaksi database. Pembatalan sebelum Dikirim mengembalikan stok.
- **BR-13 Urutan status**: Menunggu Konfirmasi, Diproses, Dikemas, Dikirim, Selesai. Dibatalkan hanya sebelum Dikirim. Selesai bersifat final.
- **BR-14 Pengiriman dan privasi**: status Dikirim wajib menyertakan kurir dan nomor resi. Pelacakan publik tidak menampilkan data pribadi atau nominal.
- **BR-15 Produk yang sudah dipesan**: tidak dapat dihapus permanen. Respons 409, admin diarahkan menonaktifkan produk.

Gunakan transaksi (`BEGIN`, `COMMIT`, `ROLLBACK`) untuk pembuatan pesanan dan pembatalan. Dengan begitu stok tidak pernah tertinggal setengah jadi.

## 10. Spesifikasi API

Format error: `{ "message": "..." }`. Gunakan kode 400 untuk validasi dan aturan bisnis, 401 untuk belum login, 403 untuk role tidak sesuai, 404 untuk data tidak ditemukan, dan 409 untuk konflik.

**Autentikasi**
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

**Publik**
- `GET /api/company-profile`
- `GET /api/categories`
- `GET /api/products?q=&category_id=` (hanya produk aktif)
- `GET /api/products/:id`
- `GET /api/tracking/:order_code` (tanpa data pribadi)

**Distributor** (login)
- `POST /api/orders` dengan body `{ "shipping_address", "items": [{ "product_id", "quantity" }] }`
- `GET /api/orders` (hanya milik sendiri)
- `GET /api/orders/:id` (hanya milik sendiri)
- `PUT /api/orders/:id/cancel` (hanya sebelum Dikirim)

**Admin** (login sebagai admin)
- `GET /api/admin/dashboard`
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- `PUT /api/products/:id/stock` dengan body `{ "qty_change", "change_type", "notes" }`
- `GET /api/stock-logs?product_id=&from=&to=`
- `GET /api/orders?status=&q=`
- `PUT /api/orders/:id/status` dengan body `{ "order_status", "courier_name?", "tracking_number?", "status_note?" }`. Endpoint ini juga menambahkan baris ke `shipment_tracking`.
- `PUT /api/orders/:id/cancel`
- `PUT /api/company-profile`

Catatan: formulir cek lingkup menulis `PATCH` untuk stok dan `POST /api/orders/:id/tracking` untuk pengiriman. Dalam v3 keduanya digabung dan memakai `PUT`, sesuai pola GET, POST, PUT, dan DELETE pada brief. Jika tim sudah mendapat persetujuan dosen untuk endpoint lama, pertahankan endpoint tersebut.

## 11. Desain Visual: Elegan, Hangat, dan Tenang

Tujuannya adalah tampilan yang terkesan premium dan tradisional tetapi tetap modern. Gunakan banyak ruang kosong, garis tipis, dan animasi yang halus. Hindari efek yang ramai.

**Palet** (simpan sebagai CSS variables di `:root`):
- Latar utama krem: `#FBF6EC`
- Latar kartu: `#FFFDF8`
- Border: `#EADFC8`
- Kuning aksen (highlight dan badge halus): `#F5C242`
- Oranye tombol utama: `#E0701E`, hover: `#C45C12`
- Cokelat tua untuk teks utama: `#2E1C10`
- Cokelat sedang untuk teks sekunder: `#6B5444`
- Hijau status Selesai: `#3F8F6B`
- Merah bata status Dibatalkan: `#A8432A`
- Status Dikirim memakai kuning tua `#C98A12` dengan teks cokelat tua

Teks di atas latar kuning memakai cokelat tua. Teks putih hanya di atas oranye tombol. Pastikan semua kombinasi memenuhi kontras WCAG AA.

**Tipografi**
- Judul: Playfair Display (serif, kesan tradisional yang elegan)
- Isi dan label: DM Sans
- Muat keduanya dari Google Fonts di `index.html` dengan `display=swap`
- Skala: h1 48 px desktop (36 px mobile), h2 32 px, h3 20 px, isi 16 px, label kecil 13 px dengan huruf kapital dan letter-spacing 0.08em

**Tata letak**
- Container maksimal 1200 px dengan padding samping 24 px
- Jarak antarbagian 96 px desktop, 64 px mobile
- Kartu dengan radius 16 px, border 1 px, dan bayangan sangat lembut
- Grid katalog 3 kolom desktop, 2 kolom tablet, 1 kolom mobile
- Navbar sticky dengan latar krem transparan dan efek blur ringan

**Komponen dan interaksi**
- Logo berupa wordmark "Brem Suling Gading Renata" dalam Playfair Display
- Hero dengan animasi fade-in dan naik sedikit (400 ms) saat halaman dimuat
- Kartu produk naik 4 px saat hover dengan transisi 200 ms
- Tombol dengan transisi warna dan sedikit penurunan saat ditekan
- Badge stok dengan titik berwarna di sebelah teks
- Timeline pelacakan dengan garis vertikal tipis; titik status aktif berwarna oranye, status yang sudah lewat berwarna hijau
- Toast notifikasi di kanan atas, muncul dan hilang dengan halus
- Skeleton loading berwarna krem untuk daftar produk dan tabel
- Modal konfirmasi untuk hapus dan batalkan
- Empty state dengan teks hangat, misalnya "Keranjang Anda masih kosong"

**Referensi visual** (hanya inspirasi, jangan menyalin desain orang lain): landing page UMKM dengan gaya branding yang tenang, dashboard pelacakan pesanan yang bersih, dan dashboard e-commerce dengan kartu ringkasan. Tim boleh mengirim tangkapan layar referensi tambahan agar AI bisa menyesuaikan.

**Aksesibilitas**: focus ring jelas, `aria-label` pada tombol ikon, struktur heading yang benar, dan hormati `prefers-reduced-motion`.

**Responsif**: mobile-first. Di mobile, navigasi distributor berada di bawah layar. Tabel admin berubah menjadi daftar kartu di layar kecil.

## 12. SEO Dasar

- Setiap halaman publik memiliki `<title>` dan `<meta name="description">` dari `company_profile` atau data produk.
- Gunakan `alt` pada semua gambar.
- Setiap produk memiliki URL dengan slug atau id yang jelas.
- Tambahkan `<html lang="id">`.

## 13. Keamanan

- Password di-hash dengan `bcryptjs`. Password dan `password_hash` tidak pernah dikembalikan oleh API.
- Validasi semua input di backend. Gunakan validasi sederhana yang ditulis sendiri, atau pustaka seperti `zod` bila tim sudah memahaminya.
- Middleware `auth` memverifikasi token. Middleware `role` memeriksa role.
- Terapkan `helmet` dan batasi CORS hanya ke `http://localhost:5173`.
- Pakai parameter placeholder `?` pada setiap query SQL. Jangan pernah menyusun SQL dari string input.

## 14. Data Awal (Seed)

- **company_profile**: nama "Brem Suling Gading Renata", `about_text` berisi ringkasan usaha brem padat khas Madiun sejak 2006 di Mejayan, Kabupaten Madiun. Nomor WhatsApp dan tautan Shopee diisi placeholder.
- **SEO**: contoh "brem madiun", "brem suling gading", dan "oleh-oleh madiun".
- **Akun**: satu admin dari `.env`, dan dua distributor demo (misalnya dari Nganjuk dan Blitar).
- **Kategori**: "Brem Original" dengan slug `brem-original`.
- **Produk**: tiga kemasan contoh dengan harga grosir, stok, dan minimal order yang berbeda. Tandai sebagai placeholder dalam README.
- **Pesanan contoh**: dua pesanan dengan status berbeda agar halaman pelacakan dapat didemokan.

## 15. Urutan Pengerjaan

Kerjakan database lebih dulu, karena merancang halaman sebelum data jelas adalah kesalahan yang sering terjadi.

1. `database.mjs`: tabel, constraint, data awal, dan ERD.
2. `rules/` dan `routes/` untuk Prioritas Tingkat 1 (lihat bagian 16).
3. Uji setiap endpoint dengan curl atau Thunder Client, termasuk masukan yang salah.
4. Frontend publik: beranda, katalog, dan detail produk.
5. Frontend distributor: login, keranjang, checkout, dan riwayat pesanan.
6. Frontend admin: dashboard, produk, stok, dan pesanan.
7. Pelacakan publik, halaman tentang dan kontak, profil dan SEO.
8. Polesan tampilan: animasi, skeleton, toast, dan responsivitas.

## 16. Prioritas Pengerjaan

Brief dosen mewajibkan standar minimum berikut. Kerjakan dulu, lalu lanjutkan fitur lain.

**Tingkat 1 (standar minimum)**
- CRUD produk dari antarmuka React (tambah, lihat, ubah, hapus)
- Tabel kedua `categories` berisi data awal dan terhubung dengan foreign key
- Aturan bisnis: stok tidak negatif, minimal order, kuantitas tidak melebihi stok, dan kategori yang masih dipakai tidak bisa dihapus
- Alur pemesanan lengkap: keranjang, checkout, stok berkurang, pesanan tersimpan
- Data tetap ada setelah server dimulai ulang
- ERD sederhana

**Tingkat 2 (fitur spesifikasi tim)**
- Login, register, dan hak akses
- Pelacakan publik dengan timeline
- Dashboard distributor dan admin
- Manajemen kategori, stok, dan riwayat stok
- Manajemen pesanan lengkap dengan pembatalan
- Profil perusahaan dan SEO
- Halaman beranda, katalog, detail, dan tentang yang lengkap
- Polesan visual

Brief menyatakan bahwa login tidak wajib. Karena tim memasukkannya dalam spesifikasi, fitur ini tetap dibangun, tetapi kerjakan setelah Tingkat 1 berjalan.

## 17. Kriteria Penerimaan

- [ ] `frontend` berjalan di 5173 dan `backend` di 3000 pada satu laptop
- [ ] Stack sesuai bagian 2 (React + Vite, Express, SQLite `node:sqlite`)
- [ ] Empat operasi CRUD produk berjalan dari antarmuka React
- [ ] Tabel `categories` berisi data awal dan terhubung dengan foreign key
- [ ] Setiap aturan bisnis di bagian 9 ditolak backend dengan pesan yang tepat
- [ ] Alur pemesanan berjalan dari katalog sampai pesanan tersimpan dan stok berkurang
- [ ] Pembatalan mengembalikan stok dan tercatat di riwayat stok
- [ ] Pelacakan publik menampilkan timeline tanpa data pribadi
- [ ] Data tetap ada setelah server dimulai ulang
- [ ] Halaman publik, distributor, dan admin sesuai daftar fitur
- [ ] Tampilan memakai palet krem, kuning, dan oranye, responsif di mobile
- [ ] ERD sederhana tersedia dan menunjukkan primary key, foreign key, dan 1:N
- [ ] Setiap anggota memiliki commit di GitHub dan bisa menjelaskan bagiannya

## 18. Skenario Demo (10 menit)

1. Tunjukkan ERD dan jelaskan primary key, foreign key, dan relasi.
2. Buka beranda dan katalog, lalu filter kategori dan cari produk.
3. Masuk sebagai distributor, tambahkan produk ke keranjang, dan coba kuantitas di atas stok. Tunjukkan pesan 400.
4. Coba kuantitas di bawah minimal order. Tunjukkan pesan 400.
5. Checkout dengan kuantitas valid. Tunjukkan kode pesanan dan stok yang berkurang.
6. Masuk sebagai admin. Konfirmasi pesanan, ubah ke Dikemas, lalu Dikirim dengan kurir dan nomor resi.
7. Buka halaman lacak pesanan dan tunjukkan timeline.
8. Coba hapus kategori yang masih dipakai. Tunjukkan respons 409.
9. Matikan server, nyalakan ulang, lalu tunjukkan data masih ada.
10. Minta satu anggota mengubah bagian kecil di kode saat demo, misalnya teks pesan error, dan menjelaskan alasannya.

## 19. Aturan Kode untuk Tim

- Logika aturan bisnis hanya ditulis di folder `rules/` di backend.
- Beri komentar singkat berbahasa Indonesia di setiap aturan bisnis.
- Gunakan nama variabel yang konsisten dengan nama kolom database.
- Setiap berkas idealnya tidak lebih dari 200 baris.
- Buat commit kecil per fitur. Setiap anggota commit dari akun GitHub masing-masing.
- Jangan menambah fitur di luar daftar ini tanpa konsultasi dengan dosen.

## 20. Asumsi Default (cantumkan di README)

- Harga grosir tampil di katalog publik sesuai spesifikasi, tetapi pemesanan hanya untuk distributor yang login.
- Pendaftaran distributor langsung aktif. Admin dapat menonaktifkan akun lewat database.
- Pembayaran tidak memakai payment gateway. Admin mengubah `payment_status` secara manual.
- Ambang stok menipis adalah 10.
- Gambar produk cukup berupa URL. Unggah file bersifat opsional.
- Versi Node.js mengikuti versi yang dipakai di latihan Minggu 8.

## 21. Output yang Diharapkan

1. Kode lengkap yang bisa dijalankan dengan `npm install`, lalu `npm run dev` di `frontend` dan `node server.mjs` di `backend`.
2. README berisi cara menjalankan, versi Node.js, variabel `.env`, akun demo, daftar endpoint, skenario demo, dan bagian Asumsi.
3. Data awal yang cukup untuk demo.
4. Tes sederhana untuk aturan bisnis di bagian 9 (BR-07, BR-09, BR-12, BR-13, dan BR-14).
