# KUNCI BOT — Ringkasan Audit Existing

Tanggal: 17 Desember 2026
Application ID existing: `1545636382318272552`

Status lokal terbaru: 99/99 tes lulus; pesan penolakan event/tournament/scrim create kini menyebut permission Manage Events secara tepat. registry lokal berisi 67 commands. AI Center menambahkan tes provider berprompt tetap, tanpa memory/tools, dibatasi satu kali per lima menit per staf. `npm ls --omit=dev` konsisten. Audit offline cache melaporkan 0, tetapi online npm audit gagal mencapai registry; pencarian advisory menemukan CVE-2026-142201 pada pg hingga 8.23.1. Mitigasi lokal menolak NUL literal/encoded dalam `DATABASE_URL`; perubahan belum ter-deploy dan harus diganti dengan versi vendor yang sudah diperbaiki bila tersedia. `/memory` memberi kontrol privasi; `/scrim` memberi alur scrim tersimpan; dropdown dashboard menggantikan input ID manual; Role Management dashboard menambah dan melepas role dengan pemeriksaan izin/hierarchy serta audit; jalur role bot menolak Administrator termasuk auto-role/reward runtime. Push GitHub dan smoke HOKAS tidak tersambung, sehingga catatan “live” di bawah hanya berlaku pada tanggal/build historis yang disebut.

## Arsitektur saat ini

- Node.js ES modules dan Discord.js v14; bot existing dijalankan di HOKAS dari repository GitHub.
- 65 slash commands; runtime default mendaftarkan command global dan membersihkan command guild stale. Development eksplisit dapat memakai scope guild.
- Fitur memakai JSON lokal dengan snapshot PostgreSQL; dashboard HTTP memakai OAuth2 Discord untuk staf.
- OpenRouter memakai model `openrouter/free`. `/gif` memakai pencarian GIFSnap tanpa key (best effort, no SLA) dan fallback Wikimedia Commons; TENOR_API_KEY tetap opsional.
- Message Content Intent telah diizinkan pada Discord Developer Portal dan `ENABLE_MESSAGE_CONTENT_INTENT=true` disimpan pada environment HOKAS atas persetujuan pemilik. HOKAS restart sukses; log menunjukkan bot ready, database tersambung, dan 65 command terdaftar. Isi pesan diperiksa sementara untuk fitur phishing/spam/mass-mention dan XP chat, tidak disimpan.

## Bukti status terkini

- Smoke live code build `0626a1f` lulus: bot ready, satu guild, 65 commands. Discord REST sync confirms `ok: true`, 65 global commands, 0 guild commands, and no registration error. Knowledge base, OpenRouter, OAuth, and PostgreSQL are available. Setelah `/ask` langsung di Discord menjawab “siap” pada code build `d60590d`, `/api/status` mencatat 1 request AI berhasil dan 0 gagal; PostgreSQL terhubung dengan empat feature snapshots.
- PostgreSQL connected dengan 4 snapshot. Counter restore/upload/backup mengukur sinkronisasi setiap restart dan dapat berubah mengikuti usia file lokal dibanding timestamp DB; payload privat tidak diperiksa.
- Provider terkonfigurasi saat ini: OpenRouter, Discord OAuth, dan PostgreSQL. `/gif` memakai GIFSnap tanpa key; Discord live pada build `8271b15` mengembalikan preview dan sumber untuk query uji.
- Discord desktop cache lama sempat menolak interaksi; setelah reload command picker menampilkan `/ask` dan `/gif` dengan deskripsi terkini, dan `/gif` berhasil live. Halaman public Discovery serta exact-name search terbuka; kartu populer listing dapat tetap memakai deskripsi cache lama.
- `/ask` diuji live untuk jawaban aturan komunitas dan pengetahuan umum; build `d09c3b2` menjawab pertanyaan RAM dengan benar. `/api/status` mencatat 1 request OpenRouter sukses, 0 gagal. `/forgetme` mengonfirmasi penghapusan memory uji.
- Verifikasi lokal: 73/73 tes lulus; `npm audit --omit=dev` pernah menemukan 0 pada pemeriksaan saat itu; temuan advisory CVE-2026-142201 pada pg hingga 8.23.1 dijelaskan pada status terbaru di atas. Commit lokal `3aa1f0b` membatasi bucket rate-limit AI; belum deployed. `/ask`, `/verification status`, `/autorole status`, dan `/starboard status` diuji live; `/help`, `/ping`, `/serverinfo`, `/emojilist`, `/serverstats`, `/randomsticker`, `/lfg list`, dan `/gif` pernah diuji live. LFG create/join/leave/close tervalidasi unit, tetapi alur interaksi lengkap belum dijalankan pada server produksi. `/rolepanel` ada di registry dengan permission Manage Roles, tetapi interaksi tombol belum terverifikasi. Command sensitif dicek ulang di runtime; pembuatan event dan turnamen juga memerlukan Manage Events.
- `smoke:live` mengunci Application ID existing, memeriksa bot/database siap, memastikan nama command unik, dan memverifikasi tepat satu `/ask` dengan deskripsi terkini; code build `0626a1f` lulus terhadap production pada 2026-12-17. Health menunjukkan 65 global commands, 0 guild commands, OpenRouter free, PostgreSQL terhubung (4 snapshots), dan tidak ada error registrasi. Portal Discord mengonfirmasi aplikasi sudah masuk Discovery, sementara kartu populer masih memakai deskripsi lama.
- Dashboard: Welcome dan Goodbye tersimpan ke `#selamat-datang` dan tetap ada setelah reload. Setelah perbaikan pemeriksaan role staf, login akun `+KUNCI+FREEMASON` berhasil memuat overview, staff console, dan config pada deployment terkini; sesi kemudian di-logout.
- Status live terbaru: KUNCI BOT memegang role `+KUNCI+ MASTER`; `/autorole status` mengonfirmasi role `+KUNCI+ Member` aktif. `/verification status` mengonfirmasi role verifikasi belum diatur. `/starboard status` mengonfirmasi kanal `#starboard`; build `0626a1f` menguji handler ambang, deduplikasi serentak, dan retry serta mencegah mention dari konten kutipan. Lima reaksi akun berbeda belum diuji di production. `/ask` di kanal staf berhasil meminta OpenRouter membalas “siap”.
- HOKAS free tier perlu verifikasi berkala. Perpanjangan +24 jam terakhir diselesaikan pengguna; uptime berkelanjutan tidak terjamin.

## Batas bukti dan pekerjaan tersisa

Modul fitur tersedia dalam kode, namun sebagian besar alur belum diuji langsung di server existing. Acceptance test untuk welcome/roles, leveling, emoji, moderation, ticket, event, dan aksi dashboard staf masih diperlukan. Fakta komunitas MGL/AMK+69 memerlukan persetujuan. Snapshot startup dan simulasi recovery tidak membuktikan kesamaan semua payload produksi setelah restart. Isi folder backups dan backup tingkat penyedia belum diverifikasi. Halaman produk Discovery publik dan exact-name search sudah tampil, tetapi kartu command populer `/ask` masih memakai deskripsi lama.

Lihat [AUDIT_REPORT.md](AUDIT_REPORT.md) dan [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) untuk evidence matrix dan rincian keterbatasan. Status master task: **belum selesai**.
