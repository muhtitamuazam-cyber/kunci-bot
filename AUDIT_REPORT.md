# KUNCI BOT — Audit & Status Implementasi

Audit diperbarui: 17 Desember 2026

## Identitas dan arsitektur

- Aplikasi Discord existing dipertahankan: Application ID `1545636382318272552`.
- Node.js ES modules, Discord.js 14, modul fitur lokal berbasis JSON, dashboard HTTP, PostgreSQL untuk audit/runtime dan snapshot fitur.
- Service existing berjalan di HOKAS dari repository ini. Token, OAuth secret, dan API key tetap berada di environment hosting; nilainya tidak dicatat di laporan.
- Bot meminta intents yang diperlukan; Message Content tetap opt-in dan harus diaktifkan hanya setelah persetujuan Discord.

## Kondisi live yang diuji

`npm run smoke:live` melakukan GET ke endpoint publik dan lulus pada 17 Desember 2026:

- `/healthz`: sehat; `/api/status`: HTTP berhasil.
- Build `04dbafc`, bot siap, satu guild, 64 slash commands.
- Application ID sesuai aplikasi existing; model `openrouter/free`; knowledge base tersedia; OpenRouter dan OAuth terkonfigurasi.
- PostgreSQL tersambung. Sesudah deploy `04dbafc`, sinkronisasi terakhir melaporkan 3 snapshot, 2 restore, 1 upload, 2 backup lokal sebelum restore, 0 row tidak dikenal.
- Tenor tidak dikonfigurasi. `/gif` memakai fallback tanpa API key.
- HOKAS gratis memerlukan verifikasi pengguna berkala; perpanjangan +24 jam terakhir dilakukan pengguna. Jangan anggap uptime jangka panjang terjamin.

Discord desktop command picker menampilkan satu `/ask` dengan deskripsi saat ini; perbaikan registrasi membersihkan command guild stale pada runtime hosted/default. Daftar live API berisi 64 command. Halaman produk Discord App Directory dapat dibuka dan Discovery aktif. Setelah hard reload, halaman memuat satu kartu `/ask`, tetapi deskripsinya masih lama (“AI belum dikonfigurasi”); hasil pencarian direktori belum diverifikasi.

## Repository dan pemeriksaan

- `npm test`: 59 lulus, 0 gagal. Alias retrieval aturan Indonesia terverifikasi live pada build `04dbafc`; `/rolepanel` button role baru diuji lokal dan menunggu deployment.
- `npm audit --omit=dev`: 0 kerentanan.
- Tes persistence mensimulasikan restore PostgreSQL, unggah lokal, backup lokal sebelum restore, penulisan, dan restart. Ini bukti simulasi, bukan pembuktian kesamaan setiap payload produksi.
- Di File Manager HOKAS sebelum deploy, `data/` menampilkan `ai-memory.json` (732 B), `economy.json` (1.2 KB), `knowledge.json` (398 B), `moderation.json` (908 B), dan `.schema.json` (62 B). Startup sesudah deploy memulihkan dua snapshot, mengunggah satu snapshot lokal, dan membuat dua backup lokal. Nama/isi file backup tersebut belum diperiksa. Isi data member tidak dibaca.
- Sebagian data JSON workspace lokal jauh lebih besar daripada file HOKAS. Data lokal tidak disalin ke produksi karena berpotensi berisi state/member yang berbeda.

## Cakupan fitur

Implementasi memiliki 64 slash commands dan modul untuk AI, member, leveling/achievement, emoji/sticker, sosial, gaming/event, moderasi, ekonomi, ticket/report staf, serta OAuth dashboard. Keberadaan command dan tes unit tidak membuktikan setiap alur Discord berhasil untuk server ini.

Hal yang masih perlu verifikasi/penyelesaian:

1. Penerimaan langsung di Discord untuk welcome/goodbye, role/verification, leveling/reward role, achievement, emoji/sticker, moderation, ticket, reminder, event, dan giveaway.
2. Alur AI lebih luas daripada satu panggilan teruji; fakta MGL dan AMK+69 perlu disetujui komunitas sebelum dijadikan pengetahuan.
3. Aksi dashboard staf terautentikasi perlu diuji end-to-end dengan akun staf dan permission Discord yang sesuai.
4. Verifikasi nilai data produksi setelah restart tanpa membuka payload privat; audit ini hanya memiliki bukti counter sinkronisasi, bukan pembandingan nilai.
5. Isi `data/backups/`, prosedur pemulihan hosting, dan backup level penyedia perlu diverifikasi.
6. Propagasi listing Discovery publik perlu diperiksa pada Discord.

## Ringkasan

Bot live dan fondasi fiturnya operasional, tetapi master task belum selesai. Jangan menyebut 99% atau 100% sampai acceptance test fitur, pemulihan data produksi, dashboard staf, dan status publik Discovery memiliki bukti langsung.
