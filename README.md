# THE OLD NORSE — Armory Dashboard

Sistem manajemen inventaris brangkas, marketplace, pemrosesan pesanan, money laundry, metal scrap, roster anggota, dan papan pesan internal secara **real-time** berbasis Firebase Realtime Database.

## Struktur Folder

```text
/
├── index.html                  # Halaman utama aplikasi (PWA-ready)
├── 404.html                    # Halaman fallback 404
├── manifest.json               # Konfigurasi PWA (Add to Home Screen di HP)
├── sw.js                       # Service Worker ringan (Network-First)
├── database.rules.json         # Referensi aturan keamanan Firebase RTDB
├── firebase.json / .firebaserc # Konfigurasi project Firebase
├── worker/
│   └── webhook-proxy.js        # Template Cloudflare Worker untuk menyembunyikan URL Discord Webhook
└── assets/
    ├── css/
    │   ├── base.css            # Variabel tema Dark/Light, reset, scrollbar
    │   ├── auth.css            # Halaman login gateway & toast
    │   ├── layout.css          # Sidebar rail desktop, mobile drawer, top bar, bottom nav
    │   └── components.css      # Batch account panel, grid katalog, responsive card tables
    └── js/
        ├── config.js           # Konfigurasi Firebase, webhook/proxy, seed default
        ├── state.js            # State aplikasi, storage, backup profil, kompresi gambar, audio ping
        ├── firebase-sync.js    # Sinkronisasi real-time granular per-node + monitor koneksi
        ├── ui.js               # Toast, modal konfirmasi/prompt, navigasi, tema, suara notifikasi
        ├── auth.js             # RBAC, login, logout aman, sesi, Discord OAuth, Account Switcher
        ├── marketplace.js      # Katalog marketplace, keranjang, voucher, checkout atomik
        ├── dashboard.js        # Ringkasan dashboard, Pesanan Saya, leaderboard, KPI staf
        ├── transactions.js     # Processing order, detail modal, release saldo, history, export CSV
        ├── inventory.js        # CRUD inventaris, stock proof terkompresi, metal scrap, money laundry
        ├── members.js          # Roster anggota, profil IC, foto profil persisten, ganti password
        ├── admin.js            # Account manager (show/hide password), voucher, blacklist, lockdown, arsip & reset keuangan, audit & backup
        └── main.js             # Bootstrap aplikasi
```

## Hierarki Role (RBAC)

| Role | Akses Utama |
| --- | --- |
| **Developer** | Akses penuh + Backup/Restore JSON, Audit Log, System Reset & Factory Reset |
| **Moderator** | Kelola Akun, Voucher, Blacklist, Lockdown Brangkas, **Arsip & Reset Keuangan (Tutup Buku Mingguan/Bulanan)**, Hapus Pesan, Edit Roster & Transaksi |
| **Don** | Edit Roster, Approve/Reject/Release Transaksi, Kelola Inventory, Metal Scrap, Money Laundry |
| **Bisnis** | Approve/Reject/Release Transaksi, Kelola Inventory, Stock Proof, Metal Scrap, Money Laundry |
| **Underboss / Consigliere / Hood father / Captain / Capo** | Panel Admin mode **Read-Only** (melihat transaksi, stok, riwayat, roster) |
| **Soldiers** | Dashboard, Marketplace (semua item), Pesanan Saya, Profil IC, Internal Message Board |
| **Associates** | Marketplace (khusus item non-restricted), Pesanan Saya, Profil IC, Internal Message Board |

## Panduan Deploy Cepat

1. **GitHub Pages / Netlify / Vercel / Cloudflare Pages:**
   - Cukup push seluruh isi folder root ke repository lalu hubungkan ke layanan hosting statis. Tidak memerlukan langkah build (`npm install` tidak dibutuhkan).
2. **Firebase Hosting:**
   - Pastikan tidak menimpa database rules di console sebelum sistem Firebase Auth aktif. Jalankan deploy hosting saja:
     ```bash
     firebase deploy --only hosting
     ```
3. **Cek Status Real-Time:**
   - Setelah live, pastikan indikator di pojok kanan atas menampilkan **`Live Sync`** berwarna hijau. Jika merah (`Offline Mode`), periksa aturan read/write pada `ton_global_state` di Firebase Console.

## Rekomendasi Keamanan Lanjutan (Opsional)

### 1. Menyembunyikan URL Discord Webhook
Deploy file `worker/webhook-proxy.js` ke Cloudflare Workers (gratis), isi 6 secret webhook di dashboard Cloudflare, lalu masukkan URL worker ke `WEBHOOK_PROXY_URL` di `assets/js/config.js` dan kosongkan URL webhook langsungnya.

### 2. Pre-Compile Tailwind CSS (Opsional)
Saat ini aplikasi memakai Tailwind CDN agar bisa langsung di-deploy tanpa build step. Jika ingin pre-compile ke file CSS lokal agar loading lebih cepat di jaringan seluler:
```bash
npx tailwindcss -i ./assets/css/base.css -o ./assets/css/tailwind.min.css --minify
```

## Backup & Pemulihan Data
Login dengan akun **Developer**, buka menu **Backup & Audit Log**, lalu klik **Download Backup** secara berkala (mingguan) untuk menyimpan salinan lengkap seluruh database ke file `.json`.
