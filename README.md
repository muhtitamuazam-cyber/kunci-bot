# KUNCI BOT starter

Starter project untuk **Application KUNCI BOT existing** (`1545636382318272552`). Tidak membuat application baru dan tidak menyimpan token di source.

## Menyiapkan token secara lokal

1. Salin `.env.example` menjadi `.env`.
2. Dari halaman Bot Discord, salin token baru yang hanya ditampilkan sekali ke `DISCORD_TOKEN` di `.env`.
3. Jalankan `npm install`.
4. Isi `DISCORD_GUILD_ID` untuk testing cepat, lalu jalankan `npm run register`.
5. Jalankan `npm start`.

`DISCORD_GUILD_ID` dikosongkan untuk registrasi global. Command global dapat memerlukan waktu propagasi; guild registration dipakai untuk development.

## Deployment HOKAS

Startup command: `node src/index.js`. Jika HOKAS menyediakan `PORT`, dashboard otomatis bind ke `0.0.0.0` pada port tersebut; lokal tetap bind ke `127.0.0.1:8787`.

Environment minimum: `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, dan `OPENROUTER_API_KEY`. Jangan commit `.env`, token, Client Secret, atau API key.

Opsional `BUILD_SHA` ditampilkan secara aman pada `/api/status` untuk membuktikan commit yang sedang berjalan; jangan isi dengan token atau secret.

Moderasi berbasis isi pesan bersifat opt-in: set `ENABLE_MESSAGE_CONTENT_INTENT=true` hanya setelah Message Content Intent disetujui dan diaktifkan pada Discord Developer Portal. Tanpa itu, anti-mass-mention tetap berjalan, sedangkan pemeriksaan URL berbasis isi pesan tidak diaktifkan.

Untuk mengaktifkan dashboard OAuth2, isi seluruh variabel berikut di HOKAS: `DISCORD_OAUTH_CLIENT_ID`, `DISCORD_OAUTH_CLIENT_SECRET`, `DISCORD_OAUTH_REDIRECT_URI`, dan `DASHBOARD_SESSION_SECRET`. Redirect URI di Discord Developer Portal harus persis sama dengan nilai environment. Opsional, isi `DASHBOARD_GUILD_ID` agar hanya user dengan `Manage Guild` atau `Administrator` pada guild existing yang bisa login. Tanpa variabel OAuth lengkap, dashboard tetap lokal dan endpoint metrics tidak dipublikasikan.

## Status verifikasi

Bot existing menggunakan Application ID `1545636382318272552`, deployment HOKAS, 61 global slash commands, dan test suite lokal. Acceptance manual di Discord, konfigurasi OAuth credential, backup hosting, dan database SQL produksi tetap memerlukan verifikasi terpisah.

## Backup dan recovery JSON

Saat bot atau dashboard mulai, `src/migrations.js` membuat snapshot semua file JSON persistence ke `data/backups/` dan mempertahankan retensi terbatas. Snapshot tidak berisi token atau API key karena secrets hanya dibaca dari environment.

Untuk recovery, hentikan bot, salin file JSON yang dipilih dari snapshot bertimestamp ke `data/` (jangan menyalin `.schema.json`), lalu jalankan test suite sebelum menyalakan bot kembali. Jangan menghapus folder `data/` atau menjalankan reset database sebagai bagian dari recovery.
