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

- Smoke live read-only lulus: build `04dbafc`, bot ready, satu guild, 64 commands, knowledge base tersedia, OpenRouter dan OAuth terkonfigurasi, PostgreSQL connected.
- Sinkronisasi terbaru setelah deploy: 3 snapshot, 2 restore, 1 upload, 2 backup lokal sebelum restore, 0 row tidak dikenal. Isi payload tidak diperiksa.
- Discord desktop command picker menampilkan satu `/ask` dengan deskripsi baru. Halaman publik Discovery terbuka; sesudah hard reload ada satu kartu `/ask`, tetapi deskripsinya masih lama (“AI belum dikonfigurasi”).
- `/ask` diuji live: jawaban nama komunitas grounded lokal; uji aturan awal mengungkap bug retrieval yang telah diperbaiki. Sesudah deploy `04dbafc`, pertanyaan yang sama mengembalikan tiga aturan dari KB; `/api/status` mencatat 1 request OpenRouter sukses, 0 gagal.
- Verifikasi lokal: 59/59 tes lulus; `npm audit --omit=dev` menemukan 0 kerentanan. `/rolepanel` button role sudah ditambahkan dan belum masuk deployment live.
- HOKAS free tier perlu verifikasi berkala. Perpanjangan +24 jam terakhir diselesaikan pengguna; uptime berkelanjutan tidak terjamin.

## Batas bukti dan pekerjaan tersisa

Modul fitur tersedia dalam kode, namun sebagian besar alur belum diuji langsung di server existing. Acceptance test untuk welcome/roles, leveling, emoji, moderation, ticket, event, dan dashboard terautentikasi masih diperlukan. Fakta komunitas MGL/AMK+69 memerlukan persetujuan. Snapshot startup dan simulasi recovery tidak membuktikan kesamaan semua payload produksi setelah restart. Isi folder backups dan backup tingkat penyedia belum diverifikasi. Halaman produk Discovery publik sudah tampil, tetapi kartu command populer `/ask` masih memakai deskripsi lama dan hasil pencarian publik belum diverifikasi.

Lihat [AUDIT_REPORT.md](AUDIT_REPORT.md) dan [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) untuk evidence matrix dan rincian keterbatasan. Status master task: **belum selesai**.
