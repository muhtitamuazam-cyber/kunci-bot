# KUNCI BOT — Ringkasan Audit Existing

Tanggal: 17 Desember 2026
Application ID existing: `1545636382318272552`

## Arsitektur saat ini

- Node.js ES modules dan Discord.js v14; bot existing dijalankan di HOKAS dari repository GitHub.
- 64 slash commands; runtime default mendaftarkan command global dan membersihkan command guild stale. Development eksplisit dapat memakai scope guild.
- Fitur memakai JSON lokal dengan snapshot PostgreSQL; dashboard HTTP memakai OAuth2 Discord untuk staf.
- OpenRouter memakai model `openrouter/free`. Tenor key opsional tidak tersedia; GIF memiliki fallback tanpa key.
- Privileged Message Content Intent tidak diminta secara default.

## Bukti status terkini

- Smoke live read-only lulus: build `fc2e167`, bot ready, satu guild, 64 commands, knowledge base tersedia, OpenRouter dan OAuth terkonfigurasi, PostgreSQL connected.
- Sinkronisasi terbaru setelah deploy: 3 ditemukan, 3 restore, 0 upload, 3 backup lokal sebelum restore, 0 row tidak dikenal. File Manager HOKAS sebelumnya menunjukkan lima file JSON/schema di `data/`; isi payload tidak diperiksa.
- Satu `/ask` terverifikasi di autocomplete sebelumnya; propagasi listing Discovery publik belum dibuktikan.
- Verifikasi lokal saat audit ini: 58/58 tes lulus; `npm audit --omit=dev` menemukan 0 kerentanan. Patch retrieval aturan berbahasa Indonesia masih perlu live deploy/verification.
- HOKAS free tier perlu verifikasi berkala. Perpanjangan +24 jam terakhir diselesaikan pengguna; uptime berkelanjutan tidak terjamin.

## Batas bukti dan pekerjaan tersisa

Modul fitur tersedia dalam kode, namun sebagian besar alur belum diuji langsung di server existing. Acceptance test untuk welcome/roles, leveling, emoji, moderation, ticket, event, dan dashboard terautentikasi masih diperlukan. Fakta komunitas MGL/AMK+69 memerlukan persetujuan. Snapshot startup dan simulasi recovery tidak membuktikan kesamaan semua payload produksi setelah restart. Isi folder backups dan backup tingkat penyedia belum diverifikasi. Discovery belum terkonfirmasi tampil di direktori publik.

Lihat [AUDIT_REPORT.md](AUDIT_REPORT.md) dan [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) untuk evidence matrix dan rincian keterbatasan. Status master task: **belum selesai**.
