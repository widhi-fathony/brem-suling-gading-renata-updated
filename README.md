# Brem Suling Gading Renata — Website Full-Stack

Aplikasi website UMKM Brem Suling Gading Renata menggunakan React + Vite, Express, dan SQLite. Seluruh tampilan menggunakan Bahasa Indonesia.

## 1. Teknologi dan versi

- Node.js **22.16.0** atau lebih baru (menggunakan modul bawaan `node:sqlite`).
- Frontend: React 18, Vite 6, React Router 6, JavaScript JSX, CSS biasa.
- Backend: Node.js ESM, Express 4, SQLite `DatabaseSync` dari `node:sqlite`.
- Autentikasi: bcryptjs + JSON Web Token.
- Database dibuat otomatis pada `backend/brem.db` ketika backend pertama kali dijalankan.

## 2. Menjalankan aplikasi

Buka dua terminal dari folder proyek ini.

**Terminal 1 — backend**

```bash
cd backend
npm install
cp .env.example .env
# Sesuaikan ADMIN_EMAIL, ADMIN_PASSWORD, dan JWT_SECRET pada .env
node server.mjs
```

Backend aktif di `http://localhost:3000`. Periksa `http://localhost:3000/api/health`.

**Terminal 2 — frontend**

```bash
cd frontend
npm install
npm run dev
```

Frontend aktif di `http://localhost:5173`.

> Pada Windows PowerShell, salin `.env.example` menjadi `.env` dengan `Copy-Item .env.example .env`.

## 3. Akun demo

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@bremsuling.id` | `Admin123!` |
| Distributor | `budi@demo.id` | `Distributor123!` |
| Distributor | `siti@demo.id` | `Distributor123!` |

Akun admin dibentuk dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD` saat tabel `users` masih kosong. Jika ingin mengubah akun seed setelah database terbentuk, hapus `backend/brem.db` lalu jalankan ulang server (tindakan ini menghapus data lokal). Untuk penggunaan nyata, segera ganti seluruh password demo dan JWT secret.

## 4. Data seed dan placeholder

- Perusahaan: Brem Suling Gading Renata, Mejayan, Kabupaten Madiun, berdiri sejak 2006.
- Kategori: Brem Original.
- Tiga produk/kemasan, harga grosir, stok, minimal order, serta dua pesanan demo adalah **data contoh untuk pengujian**, bukan data jual aktual.
- URL Shopee dan nomor WhatsApp adalah placeholder. Ganti melalui menu Admin → Profil & SEO.
- Gambar produk opsional. Isi URL gambar pada Admin → Produk.
- Data seed hanya dimasukkan ketika tabel terkait masih kosong. Database tidak di-reset ketika server dijalankan ulang.

## 5. Struktur folder

```text
backend/
  database.mjs
  server.mjs
  middleware/       # autentikasi dan role
  rules/            # aturan stok dan pesanan
  routes/           # endpoint REST
  tests/            # tes aturan bisnis
frontend/
  src/
    components/     # navbar, footer, kartu, badge, timeline, modal
    context/        # Auth, Cart, Toast
    pages/
      public/       # beranda, katalog, detail, lacak, tentang
      auth/         # masuk, daftar
      distributor/  # dashboard, keranjang, checkout, riwayat
      admin/        # dashboard, produk, kategori, stok, pesanan, profil
    api.js
    styles.css
```

## 6. Daftar endpoint

### Autentikasi

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Publik

- `GET /api/company-profile`
- `GET /api/categories`
- `GET /api/products?q=&category_id=`
- `GET /api/products/:id`
- `GET /api/tracking/:order_code`

### Distributor dan Admin

- `POST /api/orders` — khusus distributor
- `GET /api/orders` — daftar pesanan; distributor hanya melihat miliknya
- `GET /api/orders/:id` — distributor hanya dapat membaca pesanan miliknya
- `PUT /api/orders/:id/cancel`

### Khusus Admin

- `GET /api/admin/dashboard`
- `GET /api/products/manage`
- `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`
- `PUT /api/products/:id/stock`
- `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- `GET /api/stock-logs?product_id=&from=&to=`
- `PUT /api/orders/:id/status`
- `GET /api/orders?status=&q=`
- `PUT /api/company-profile`

Format error API: `{ "message": "..." }`. Token dikirim dengan `Authorization: Bearer <token>`.

## 7. Aturan bisnis penting

- Hanya distributor yang dapat membuat pesanan grosir melalui website.
- Harga `unit_price` disalin dari harga grosir ketika pesanan dibuat.
- Stok, item pesanan, total pesanan, dan tracking awal dibuat dalam satu transaksi SQLite.
- Setiap perubahan stok ditulis ke `stock_logs`.
- Pembatalan sebelum status Dikirim mengembalikan stok dan menambahkan log pembatalan.
- Status pesanan harus mengikuti urutan Menunggu Konfirmasi → Diproses → Dikemas → Dikirim → Selesai.
- Status Dikirim wajib menyertakan nama kurir dan nomor resi.
- Data pelacakan publik tidak menyertakan nama, alamat, atau total pembayaran.
- Produk yang pernah dipesan tidak dapat dihapus permanen. Nonaktifkan produk tersebut.
- Kategori yang masih direferensikan produk tidak dapat dihapus.

## 8. Pengujian aturan bisnis

Dari folder `backend` jalankan:

```bash
npm test
```

Tes yang disediakan mencakup stok negatif (BR-07), batas kuantitas (BR-09), pengurangan/pengembalian stok (BR-12), urutan status (BR-13), dan kewajiban kurir/resi (BR-14). Tes memakai database demo lokal dan membuat transaksi uji yang dibatalkan kembali.

## 9. Skenario demo 10 menit

1. Buka ERD di `docs/ERD.md`, jelaskan PK, FK, dan relasi 1:N.
2. Tunjukkan beranda, katalog, filter kategori, dan pencarian produk.
3. Masuk sebagai distributor demo, pilih produk, dan masukkan kuantitas melebihi stok.
4. Uji kuantitas di bawah minimal order.
5. Checkout dengan kuantitas valid; tunjukkan kode pesanan dan stok berkurang.
6. Masuk sebagai admin, konfirmasi dan ubah status sampai Dikemas.
7. Ubah status ke Dikirim dengan nama kurir dan nomor resi.
8. Buka halaman `/lacak?kode=KODE_PESANAN` untuk melihat timeline.
9. Coba hapus kategori yang masih dipakai produk; sistem menolak dengan 409.
10. Restart backend dan tunjukkan data tetap tersimpan.

## 10. Asumsi default

- Harga grosir ditampilkan di katalog publik, tetapi pemesanan hanya oleh distributor yang masuk.
- Pendaftaran distributor langsung aktif.
- Pembayaran tanpa payment gateway; `payment_status` saat ini diinisialisasi `Belum Dibayar` dan dikelola manual di database.
- Ambang stok menipis adalah 10 unit.
- Gambar produk menggunakan URL; unggah file tidak diimplementasikan.
- Versi Node mengikuti versi latihan, minimal Node 22.5 untuk `node:sqlite`.
- Nomor WhatsApp, tautan Shopee, harga, stok, dan jumlah kemasan seed harus dikonfirmasi dan diganti oleh pemilik UMKM sebelum website dipublikasikan.

## 11. Catatan pengembangan

Implementasi ini merupakan fondasi proyek akhir yang dapat dijalankan secara lokal. Sebelum deployment publik, tambahkan HTTPS, pengelolaan secret melalui environment deployment, kebijakan backup database, pemantauan log, validasi tambahan, dan proses perubahan status pembayaran. Jangan menggunakan password demo atau `JWT_SECRET` contoh di lingkungan produksi.


## Logo, gambar produk, dan tautan Shopee

Salin folder `img` yang berisi aset dari tim ke `frontend/public/img/` (buat folder `public` jika belum ada). Nama file harus persis:
- `logo brem.png` untuk logo navbar, footer, dan placeholder katalog.
- `Brem suling gading hijau.png` untuk kemasan kecil.
- `Brem suling gading merah.png` untuk kemasan sedang.
- `Brem suling gading ungu.png` untuk kemasan besar.

Tautan Shopee toko: https://shopee.co.id/bremsulinggading_renata#product_list
