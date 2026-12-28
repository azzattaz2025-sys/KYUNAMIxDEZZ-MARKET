# DEZXKYU Store — starter project

Starter website toko digital dengan desain Glassmorphism. Ini fondasi awal, bukan sistem produksi yang sudah terhubung. Isi konfigurasi dan lakukan pengujian sebelum menerima pembayaran asli.

## Isi folder
- `index.html`, `style.css`, `app.js`: website katalog, auth, dan pembuatan pesanan dasar.
- `supabase/schema.sql`: tabel dan Row Level Security.
- `worker/telegram-notify.js`: endpoint notifikasi Telegram untuk Supabase Database Webhook.

## Yang perlu disiapkan
1. Akun Cloudflare untuk Pages dan Workers.
2. Project Supabase.
3. Bot Telegram dan chat ID owner.
4. Domain milik sendiri serta akses DNS.
5. QR pembayaran milik owner (ditambahkan setelah halaman pembayaran dibuat).

## Langkah awal lewat HP
1. Buat project baru di Supabase.
2. Buka SQL Editor, jalankan seluruh isi `supabase/schema.sql`.
3. Buka Project Settings > API. Salin Project URL dan anon/public key.
4. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `app.js`. Hanya anon key yang boleh ada di browser; jangan pernah masukkan `service_role`.
5. Buat satu akun owner melalui website. Setelah akun terdaftar, jalankan SQL:
   `update public.profiles set role='admin' where email='EMAIL_OWNER';`
6. Upload folder project ke GitHub, lalu hubungkan repository ke Cloudflare Pages. Build command kosong; output directory `/` atau root repository.
7. Tambahkan custom domain melalui Pages > Custom domains. Ikuti instruksi DNS Cloudflare sampai status Active.
8. Buat Telegram bot melalui BotFather. Simpan token sebagai Worker Secret `TELEGRAM_BOT_TOKEN`; simpan chat ID sebagai `TELEGRAM_CHAT_ID`; buat secret acak `WEBHOOK_SECRET`.
9. Deploy `worker/telegram-notify.js` sebagai Worker. Atur Supabase Database Webhook ke URL Worker dan tambahkan header `x-webhook-secret`.

## Status fitur pada starter
- Katalog: terhubung ke tabel products.
- Login/daftar: Supabase Auth.
- Buat order dasar: tabel orders.
- Riwayat order dasar: tabel orders.
- Upload bukti pembayaran, panel admin lengkap, QR checkout, persetujuan pembayaran, serta proses pengiriman manual/otomatis: perlu tahap implementasi berikutnya sebelum toko dipakai transaksi.

## Keamanan penting
- Jangan pernah kirim bot token, service role key, password, atau secret ke chat publik, GitHub, atau file frontend.
- Aktifkan verifikasi email dan proteksi akun owner.
- Bukti pembayaran disimpan di bucket private, bukan URL publik.
- Jangan mengubah status pesanan hanya berdasarkan unggahan gambar. Owner wajib mencocokkan transaksi di aplikasi pembayaran/bank.
- Jangan menjual atau mengirim alat untuk membobol akun, mengambil OTP, menyalahgunakan nomor, atau mengakses sistem tanpa izin. Gunakan toko untuk produk digital yang legal dan aman.


## Catatan deployment (versi diperbaiki)
- Ini website statis: tidak perlu npm install atau build command. Pastikan `index.html`, `style.css`, dan `app.js` berada di root folder yang di-deploy.
- Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `app.js` sebelum deploy ulang. Gunakan Project URL dan publishable/anon key saja; jangan gunakan service_role/secret key.
- File `worker/telegram-notify.js` adalah Worker terpisah, bukan file yang dijalankan Pages. Deploy hanya jika notifikasi Telegram disiapkan.
- Starter ini belum menyediakan dashboard admin, upload bukti pembayaran, QR checkout, atau panel pengiriman. Produk awal perlu dimasukkan melalui Supabase Table Editor atau SQL Editor.
