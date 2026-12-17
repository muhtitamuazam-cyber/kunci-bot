# KUNCI BOT — Uji terbaru

Tanggal: 17 Desember 2026  
Build live yang diuji: `d37f047`  
Application ID: `1545636382318272552` (aplikasi existing)

## Lulus

- `npm test`: 104/104 tes lulus, 0 gagal.
- `node --check` untuk seluruh berkas JavaScript di `src/`, termasuk patch dashboard AI lokal: lulus.
- `git diff --check`: lulus. Production tetap pada build `d37f047`; perubahan lokal belum dipush/deploy dan mencakup perbaikan feedback AI dashboard, 3 regression tests, smoke checks tambahan, serta pembaruan audit.
- `npm ls --omit=dev --depth=0`: dependency production konsisten.
- `npm audit --omit=dev --json`: 0 advisory untuk 49 dependency production.
- `npm run smoke:live`: lulus terhadap `https://kunci-bot-762ce3.subhub.tr`; script lokal kini juga memeriksa halaman ToS/Privacy dan HTTP 401 pada empat endpoint staf tanpa sesi.
- `/healthz`: `ok=true`, `botReady=true`.
- `/api/status`: build `d37f047`, bot siap, 67 command global terdaftar, tidak ada error sinkronisasi, satu guild, PostgreSQL tersambung dengan empat snapshot, knowledge base tersedia, OpenRouter `openrouter/free` terkonfigurasi.
- Application ID live sesuai aplikasi Discord existing.
- Registry live berisi 67 nama unik, tepat satu `/ask`, satu `/gif`, 67 global, 0 guild; backend tidak mendaftarkan duplikat `/ask`. Screenshot picker Discord lama yang menampilkan dua baris belum diperiksa ulang pada client terbaru.
- URL kebijakan yang dipasang pada listing, `/terms-of-service` dan `/privacy-policy`, keduanya HTTP 200 dan memiliki judul/isi halaman ToS dan Privacy KUNCI BOT. Slug `/terms`, `/privacy`, dan `/support` bukan URL yang dipasang; respons fallback dashboard pada slug itu bukan kerusakan route kebijakan.
- Uji endpoint live tanpa sesi staf: `/api/dashboard`, `/api/staff`, `/api/metrics`, dan POST `/api/ai/test` semuanya menolak dengan HTTP 401.
- Tombol uji provider pada dashboard HOKAS build `d37f047` menjalankan request sukses: `/api/status` mencatat 1 request, 1 sukses, 0 gagal, 54 prompt token, 24 completion token, tanpa error provider. Secret tidak ditampilkan.
- Uji dashboard live setelah provider sukses menampilkan parse error dari refresh ringkasan; pesan tersebut menimpa keberhasilan AI. Patch lokal kini memisahkan hasil provider dari kegagalan refresh, memberi error aman untuk respons non-JSON, dan mempertahankan status sukses. Tiga regression tests untuk kondisi ini lulus. Patch belum dipush/deploy.
- Panggilan kontrol setara melalui Windows PowerShell ke OpenRouter sebelumnya juga berhasil; Node fetch lokal tetap gagal jaringan. Uji dashboard production yang sukses membuktikan jalur provider dari HOKAS dapat berjalan.

## Belum terbukti oleh uji ini

- `/ask` langsung belum diuji dari Discord. Dashboard provider test mengonfirmasi HOKAS dapat memanggil OpenRouter, tetapi belum membuktikan alur command, knowledge retrieval, atau memory dalam percakapan.
- Banyak workflow Discord produksi belum diuji end-to-end: member join/verification, XP/reward, achievement, aksi moderasi, ticket, event/reminder/giveaway, perubahan role, dan aksi dashboard.
- Empat snapshot PostgreSQL membuktikan koneksi dan jumlah snapshot, bukan kesamaan isi setiap data produksi atau uji pemulihan provider.
- Backup hosting HOKAS, propagation teks Discovery, serta pengetahuan komunitas MGL/AMK+69 belum memperoleh acceptance evidence lengkap.

## Kesimpulan

Build aktif dan smoke/tes otomatis lulus. Ini tidak membuktikan seluruh fitur master task lulus acceptance; belum ada persentase keseluruhan yang dapat dihitung dari bukti ini.
