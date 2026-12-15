# ERD — Brem Suling Gading Renata

```mermaid
erDiagram
    USERS ||--o{ ORDERS : membuat
    USERS ||--o{ STOCK_LOGS : mencatat
    USERS ||--o{ SHIPMENT_TRACKING : memperbarui
    USERS ||--o{ COMPANY_PROFILE : memperbarui
    CATEGORIES ||--o{ PRODUCTS : mengelompokkan
    PRODUCTS ||--o{ ORDER_ITEMS : dipesan
    PRODUCTS ||--o{ STOCK_LOGS : memiliki
    ORDERS ||--|{ ORDER_ITEMS : terdiri_dari
    ORDERS ||--o{ SHIPMENT_TRACKING : memiliki_riwayat

    USERS {
      INTEGER id PK
      TEXT full_name
      TEXT email UK
      TEXT password_hash
      TEXT phone_number
      TEXT role
      TEXT business_name
      TEXT shipping_address
    }
    CATEGORIES {
      INTEGER id PK
      TEXT category_name UK
      TEXT slug UK
      TEXT description
    }
    PRODUCTS {
      INTEGER id PK
      TEXT product_name
      TEXT slug UK
      INTEGER distributor_price
      INTEGER stock_qty
      INTEGER min_order_qty
      INTEGER is_active
      INTEGER category_id FK
    }
    COMPANY_PROFILE {
      INTEGER id PK
      TEXT company_name
      TEXT about_text
      TEXT shopee_url
      TEXT contact_phone
      TEXT seo_title
      TEXT seo_description
      TEXT seo_keywords
      INTEGER updated_by FK
    }
    ORDERS {
      INTEGER id PK
      TEXT order_code UK
      INTEGER distributor_id FK
      TEXT shipping_address
      TEXT order_status
      TEXT payment_status
      TEXT courier_name
      TEXT tracking_number
      INTEGER total_amount
    }
    ORDER_ITEMS {
      INTEGER id PK
      INTEGER order_id FK
      INTEGER product_id FK
      INTEGER quantity
      INTEGER unit_price
      INTEGER subtotal
    }
    STOCK_LOGS {
      INTEGER id PK
      INTEGER product_id FK
      INTEGER admin_id FK
      TEXT change_type
      INTEGER qty_change
      INTEGER stock_after
      TEXT notes
    }
    SHIPMENT_TRACKING {
      INTEGER id PK
      INTEGER order_id FK
      TEXT tracking_status
      TEXT status_note
      TEXT courier_name
      TEXT tracking_number
      INTEGER updated_by FK
    }
```

## Ringkasan kardinalitas

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| `categories` → `products` | 1:N | Satu kategori dapat memiliki banyak produk; satu produk memiliki satu kategori. |
| `users` → `orders` | 1:N | Satu distributor dapat membuat banyak pesanan. |
| `orders` → `order_items` | 1:N | Satu pesanan terdiri dari satu atau lebih item. |
| `products` → `order_items` | 1:N | Satu produk dapat muncul pada banyak detail pesanan. |
| `products` → `stock_logs` | 1:N | Satu produk memiliki banyak catatan pergerakan stok. |
| `orders` → `shipment_tracking` | 1:N | Satu pesanan memiliki beberapa riwayat status pengiriman. |
| `users` → `stock_logs` | 1:N | Satu admin dapat mencatat banyak perubahan stok. |
| `users` → `shipment_tracking` | 1:N | Satu admin dapat memperbarui banyak riwayat status. |

`UK` = unique key; `PK` = primary key; `FK` = foreign key. Diagram memasukkan tabel sesuai skema database aplikasi.
