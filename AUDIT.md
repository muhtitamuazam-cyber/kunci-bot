# KUNCI BOT — Ringkasan Audit Existing

Tanggal: 17 Desember 2026
Application ID existing: `1545636382318272552`

## Arsitektur saat ini

- Node.js ES modules dan Discord.js v14; bot existing dijalankan di HOKAS dari repository GitHub.
- 65 slash commands; runtime default mendaftarkan command global dan membersihkan command guild stale. Development eksplisit dapat memakai scope guild.
- Fitur memakai JSON lokal dengan snapshot PostgreSQL; dashboard HTTP memakai OAuth2 Discord untuk staf.
- OpenRouter memakai model `openrouter/free`. `/gif` memakai pencarian GIFSnap tanpa key (best effort, no SLA) dan fallback Wikimedia Commons; TENOR_API_KEY tetap opsional.
- Message Content Intent telah diizinkan pada Discord Developer Portal dan `ENABLE_MESSAGE_CONTENT_INTENT=true` disimpan pada environment HOKAS atas persetujuan pemilik. HOKAS restart sukses; log menunjukkan bot ready, database tersambung, dan 65 command terdaftar. Isi pesan diperiksa sementara untuk fitur phishing/spam/mass-mention dan XP chat, tidak disimpan.

## Bukti status terkini

- Smoke live read-only terbaru lulus: bot ready, satu guild, 65 commands. Discord REST sync status confirms `ok: true`, 65 global commands, 0 guild commands, and no registration error. Knowledge base, OpenRouter, OAuth, and PostgreSQL are available.
- PostgreSQL connected dengan 4 snapshot. Counter restore/upload/backup mengukur sinkronisasi setiap restart dan dapat berubah mengikuti usia file lokal dibanding timestamp DB; payload privat tidak diperiksa.
- Provider terkonfigurasi saat ini: OpenRouter, Discord OAuth, dan PostgreSQL. Pencarian GIF memakai GIFSnap tanpa key; sumber Wikimedia Commons adalah fallback tambahan. Uji live sebelumnya gagal karena pencarian Commons tidak menghasilkan GIF yang cocok.
- Discord desktop command picker menampilkan satu `/ask` dengan deskripsi baru. Halaman publik Discovery dan exact-name search terbuka; sesudah hard reload ada satu kartu `/ask`, tetapi deskripsinya masih lama (“AI belum dikonfigurasi”).
- `/ask` diuji live untuk jawaban aturan komunitas dan pengetahuan umum; build `d09c3b2` menjawab pertanyaan RAM dengan benar. `/api/status` mencatat 1 request OpenRouter sukses, 0 gagal. `/forgetme` mengonfirmasi penghapusan memory uji.
- Verifikasi lokal terbaru: 64/64 tes lulus; `npm audit --omit=dev` menemukan 0 kerentanan. `/help`, `/ask`, `/ping`, `/serverinfo`, `/emojilist`, `/serverstats`, `/randomsticker`, dan `/lfg list` diuji live. LFG create/join/leave/close tervalidasi unit, tetapi alur interaksi lengkap belum dijalankan pada server produksi. `/rolepanel` ada di registry dengan permission Manage Roles, tetapi interaksi tombol belum terverifikasi.
- `smoke:live` mengunci Application ID existing, memeriksa bot/database siap, memastikan nama command unik, dan memverifikasi tepat satu `/ask` dengan deskripsi terkini; pemeriksaan lulus terhadap production. Portal Discord mengonfirmasi aplikasi sudah masuk Discovery, sementara kartu populer masih memakai deskripsi lama.
- Dashboard: Welcome dan Goodbye tersimpan ke `#selamat-datang` dan tetap ada setelah reload. Setelah perbaikan pemeriksaan role staf, login akun `+KUNCI+FREEMASON` berhasil memuat overview, staff console, dan config pada deployment terkini; sesi kemudian di-logout.
- HOKAS free tier perlu verifikasi berkala. Perpanjangan +24 jam terakhir diselesaikan pengguna; uptime berkelanjutan tidak terjamin.

## Batas bukti dan pekerjaan tersisa

Modul fitur tersedia dalam kode, namun sebagian besar alur belum diuji langsung di server existing. Acceptance test untuk welcome/roles, leveling, emoji, moderation, ticket, event, dan aksi dashboard staf masih diperlukan. Fakta komunitas MGL/AMK+69 memerlukan persetujuan. Snapshot startup dan simulasi recovery tidak membuktikan kesamaan semua payload produksi setelah restart. Isi folder backups dan backup tingkat penyedia belum diverifikasi. Halaman produk Discovery publik dan exact-name search sudah tampil, tetapi kartu command populer `/ask` masih memakai deskripsi lama.

Lihat [AUDIT_REPORT.md](AUDIT_REPORT.md) dan [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) untuk evidence matrix dan rincian keterbatasan. Status master task: **belum selesai**.
