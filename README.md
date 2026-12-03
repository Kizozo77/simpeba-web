# SIMPeBa Web — Sistem Informasi Manajemen Pengadaan dan Barang Gudang

Antarmuka web front-end untuk pengelolaan inventaris dan stok gudang **Universitas Malikussaleh** (SIMPeBa v1), terintegrasi dengan layanan REST API v1.2.2.

## Fitur Utama (Versi 1)
- **Autentikasi & Kendali Akses Berbasis Peran (`ADMIN` & `PENGINPUT`):** Pembatasan hak akses fitur sesuai peran pengguna.
- **Manajemen Kategori Barang (`GET` & `POST /categories`):** Pengelolaan pengelompokan jenis inventaris gudang.
- **Katalog & Master Barang (`GET` & `POST /products`):** Pencarian waktu nyata, filter kategori, pengurutan, paginasi, serta pendaftaran barang baru (mendukung *barcode* pabrik maupun pembuatan kode internal `UNM-` otomatis).
- **Pemindaian Barcode & Pencatatan Stok (`GET /products/by-barcode` & `POST /stock-movements`):** Input `SALDO_AWAL` dan `PENYESUAIAN` stok fisik dengan kalkulasi konversi kemasan dan proteksi *idempotency* (`client_uuid`).
- **Riwayat Mutasi Stok (`GET /stock-movements`):** Log audit transaksi stok dalam zona waktu WIB dengan filter multi-parameter.
- **Cetak Label Barcode PDF A4 (`POST /labels/print`):** Pembuatan lembar label siap cetak ukuran A4 (tata letak Grid 3×8 dan Grid 4×10).

## Cara Menjalankan di Lokal
1. Instal dependensi:
   ```bash
   npm install