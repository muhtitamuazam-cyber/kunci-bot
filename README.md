# KUNCI BOT starter

Starter project untuk **Application KUNCI BOT existing** (`1545636382318272552`). Tidak membuat application baru dan tidak menyimpan token di source.

## Menyiapkan token secara lokal

1. Salin `.env.example` menjadi `.env`.
2. Dari halaman Bot Discord, salin token baru yang hanya ditampilkan sekali ke `DISCORD_TOKEN` di `.env`.
3. Jalankan `npm install`.
4. Isi `DISCORD_GUILD_ID` untuk testing cepat, lalu jalankan `npm run register`.
5. Jalankan `npm start`.

`DISCORD_GUILD_ID` dikosongkan untuk registrasi global. Command global dapat memerlukan waktu propagasi; guild registration dipakai untuk development.

## Status

Ini adalah fondasi Phase 1: gateway minimum, idempotent slash-command registration, timeout-safe interaction handling, dan secret handling. Fitur produksi lain belum boleh diklaim selesai sebelum source/database existing dan pengujian tersedia.
