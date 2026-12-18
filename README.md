# KUNCI BOT starter

Starter project untuk **Application KUNCI BOT existing** (`1545636382318272552`). Tidak membuat application baru dan tidak menyimpan token di source.

## Menyiapkan token secara lokal

1. Salin `.env.example` menjadi `.env`.
2. Gunakan token bot existing di `DISCORD_TOKEN` dalam `.env` lokal. Jangan reset atau mengganti token existing sebagai bagian dari setup ini.
3. Jalankan `npm install`.
4. Untuk testing slash command pada server development, set `NODE_ENV=development` dan isi `DISCORD_GUILD_ID`, lalu jalankan `npm run register`.
5. Jalankan `npm start`.

Di production, bot mendaftarkan command global dan menghapus scope guild stale pada `DISCORD_GUILD_ID` agar member tidak melihat command duplikat. Skrip `npm run register` mengikuti aturan yang sama: hanya `NODE_ENV=development` yang mendaftarkan command ke global dan guild sekaligus; mode default membersihkan scope guild. Command global dapat memerlukan waktu propagasi Discord.

Pengumuman ulang tahun memakai zona waktu `Asia/Jakarta` secara default; set `BOT_TIMEZONE` ke zona waktu IANA lain jika server memakai zona berbeda.

## Deployment HOKAS

Startup command: `node src/index.js`. Jika HOKAS menyediakan `PORT`, dashboard otomatis bind ke `0.0.0.0` pada port tersebut; lokal tetap bind ke `127.0.0.1:8787`.

Environment minimum: `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`, dan `OPENROUTER_API_KEY`. Jangan commit `.env`, token, Client Secret, atau API key.

Model AI default `openrouter/free`, agar request memakai router model gratis OpenRouter; ketersediaan dan batas request mengikuti provider. Jangan mengubah ke model berbayar kecuali memang diinginkan.

Opsional `BUILD_SHA` ditampilkan secara aman pada `/api/status` untuk membuktikan commit yang sedang berjalan; jangan isi dengan token atau secret.

Moderasi berbasis isi pesan memerlukan Message Content Intent di Discord Developer Portal dan `ENABLE_MESSAGE_CONTENT_INTENT=true`. Keduanya kini aktif pada deployment HOKAS dengan persetujuan pemilik. Bot memeriksa teks pesan sementara untuk deteksi URL berbahaya, spam/mass-mention, dan XP chat; isi pesan tidak disimpan.

OpenRouter, Discord OAuth, dan PostgreSQL sudah dikonfigurasi pada hosting existing. `/gif` memakai endpoint pencarian GifSnap tanpa API key, lalu mencoba Wikimedia Commons sebagai fallback tambahan. `TENOR_API_KEY` opsional; layanan GIFSnap adalah best effort tanpa SLA dan hasil media tetap tunduk pada hak pemilik sumbernya.

Untuk menjalankan dashboard OAuth2 di environment baru/lokal, isi `DISCORD_OAUTH_CLIENT_ID`, `DISCORD_OAUTH_CLIENT_SECRET`, HTTPS `DISCORD_OAUTH_REDIRECT_URI`, `DASHBOARD_SESSION_SECRET`, dan `DASHBOARD_GUILD_ID` untuk guild existing yang dikelola. Variabel ini sudah tersedia pada hosting HOKAS existing. Redirect URI di Discord Developer Portal harus persis sama dengan nilai environment. Hanya user dengan `Manage Guild` atau `Administrator` pada guild target yang bisa login. Tanpa konfigurasi ini, endpoint metrics dan dashboard tetap terkunci.

## Migrasi ke VPS

Rencana, script deploy, dan runbook ada di [VPS_MIGRATION.md](VPS_MIGRATION.md). Ringkasnya: VPS Ubuntu 24.04 + Node 22 + Caddy HTTPS + systemd (`deploy/kunci-bot.service`), dashboard bind `127.0.0.1:8787`, dan `DATABASE_URL` PostgreSQL existing dipakai ulang sehingga snapshot otomatis dipulihkan. Installer: `KUNCI_DOMAIN=... sudo -E bash deploy/install-vps.sh`. Jangan jalankan `npm test` di direktori produksi karena test menulis ke `data/`; gunakan `deploy/test-isolated.sh` atau installer yang menjalankan test di salinan sementara.

## Status verifikasi

### Snapshot terkini — 2026-12-18

`npm run smoke:live` passed against live build `af9371f` (docs-only commit on top of `cac6a02`): bot ready, existing Application ID `1545636382318272552`, 68 global slash commands, PostgreSQL and JSON persistence connected (7 snapshots), OpenRouter free model and community knowledge base configured, and one ZEPETO feed guild active. `npm test` passed 120/120 from an isolated copy; `npm audit --omit=dev` found 0 vulnerabilities. The OAuth start endpoint `/auth/discord` returned HTTP 302 to Discord with client ID `1545636382318272552` and the existing callback. `deploy/install-vps.sh`, `deploy/test-isolated.sh`, Caddyfile, systemd unit, and `.env` template are prepared and syntax-checked; actual VPS provisioning waits for the owner's VPS IP and domain. The knowledge base now contains the rules and sanctions from KUNCI `#peraturan` and the documented MGL server tag; AMK+69 details remain unavailable in the server. A prior authenticated dashboard provider check returned “Provider merespons · 4106 ms” on 2026-12-18 03:10 UTC; a new post-deploy check is pending because the dashboard session expired. `/addemoji` validates public HTTPS downloads and caps image size; no production upload was performed. These checks do not establish Discord AutoMod alert delivery, effective role/channel access, or a complete newcomer verification journey; see [SERVER_AUDIT.md](SERVER_AUDIT.md). The dated paragraphs below are historical snapshots and their older build/command counts are superseded by this section.

Status kerja lokal diperiksa pada 2026-12-17; branch `codex/kunci-bot-upgrade-20261216` berisi 67 slash commands dan 101 tes lulus. `/memory` memberi kontrol privasi dan conversation history menggunakan kunci per-user yang sama dengan opt-out/forget-me; anti-raid join window memiliki batas ukuran; `/scrim` mendukung workflow event; dropdown dashboard memilih role/kanal existing dan menyediakan aksi role staf dengan permission, hierarchy, penolakan role Administrator, dan audit. AI Center memiliki tes koneksi provider prompt tetap tanpa memory/tools. `npm ls --omit=dev` konsisten dan audit npm online terbaru melaporkan 0 advisory. Advisory CVE-2026-142201 terpisah tetap menyebut versi pg terpasang terdampak; npm belum menyediakan pg/pg-protocol versi perbaikan. Helper lokal menolak NUL literal dan `%00` pada `DATABASE_URL`, tetapi belum ter-deploy. Smoke live gagal karena HOKAS timeout pada `/healthz`. Commits `1e483f5`, `b4a4edf`, dan `a340d4b` sudah ter-push. Build `0626a1f` di bawah adalah build live terakhir yang pernah terbukti, bukan status live saat ini. Lihat [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) untuk acceptance yang belum selesai.

Bot existing menggunakan Application ID `1545636382318272552`, deployment HOKAS, 65 slash commands, OpenRouter free routing, dan PostgreSQL untuk snapshots fitur. Smoke live pada code build `0626a1f` mengonfirmasi bot siap, database tersambung dengan 4 snapshot, serta Discord REST menerima 65 global commands dan membersihkan guild scope. Uji langsung `/ask` di kanal staf memanggil OpenRouter dan membalas “siap”; `/api/status` mencatat 1 request sukses dan 0 gagal. Uji provider terpisah untuk translate, summarize, dan explain juga berhasil dengan teks sintetis. `/help`, `/ping`, `/serverinfo`, `/emojilist`, `/serverstats`, `/randomsticker`, `/lfg list`, dan `/gif` lulus uji live sebelumnya. `/gif` mengembalikan preview GifSnap, sumber, dan URL setelah cache command Discord di-reload. `/autorole status` mengonfirmasi `+KUNCI+ Member` aktif; KUNCI BOT memegang role `+KUNCI+ MASTER`. `/starboard status` mengonfirmasi kanal `#starboard` dan ambang 5 ⭐; handler diuji untuk threshold, dedupe serentak, retry, dan mencegah ping dari konten. Uji produksi dengan 5 akun berbeda belum dilakukan. `/verification status` mengonfirmasi role verifikasi belum disetel, dan tombol `/rolepanel` belum diuji. Commit lokal `3aa1f0b` menambahkan batas memori rate-limit AI dan lulus 73/73 tes, tetapi belum ter-deploy karena koneksi GitHub/HOKAS sedang gagal. GIFSnap gratis adalah best effort tanpa SLA; hak penggunaan tiap media mengikuti pemilik sumber. Halaman produk publik dan exact-name search tersedia; kartu populer Discovery dapat memakai deskripsi cache lama. Pemulihan nilai payload belum dibandingkan. HOKAS gratis memerlukan verifikasi berkala. Approval knowledge MGL/AMK+69, acceptance manual alur fitur, moderasi end-to-end, serta backup tingkat hosting masih belum selesai. Audit offline cache pernah melaporkan 0, tetapi audit online gagal; pemeriksaan advisory menemukan CVE-2026-142201 pada pg hingga 8.23.1, dengan mitigasi NUL pada DATABASE_URL yang masih lokal.

## Backup dan recovery JSON

Saat bot mulai, `src/migrations.js` membuat snapshot file JSON persistence ke `data/backups/` dan mempertahankan retensi terbatas. Proses dashboard hanya membaca persistence dan tidak menjalankan backup/schema migration. Snapshot tidak berisi token atau API key karena secrets hanya dibaca dari environment.

Untuk recovery, hentikan bot, salin file JSON yang dipilih dari snapshot bertimestamp ke `data/` (jangan menyalin `.schema.json`), lalu jalankan test suite sebelum menyalakan bot kembali. Jangan menghapus folder `data/` atau menjalankan reset database sebagai bagian dari recovery.

## Snapshot fitur ke PostgreSQL atau MySQL

Jika `DATABASE_URL` PostgreSQL tersedia, bot menyimpan delapan berkas data fitur ke tabel `kunci_json_snapshots` pada database yang sama dengan tabel audit/runtime. Saat startup bot memulihkan snapshot database yang lebih baru ke berkas lokal; berkas lokal yang lebih baru diunggah. Sebelum pemulihan, salinan lokal dibuat di `data/backups/`. Tulisannya diserialkan per berkas, dan koneksi yang gagal dicoba lagi. `/api/status` merangkum jumlah snapshot, restore, upload, dan backup pada sinkronisasi startup terakhir. Role database perlu izin `CREATE TABLE` dan `SELECT`/`INSERT`/`UPDATE` pada tabel tersebut.

Alternatifnya, konfigurasi MySQL melalui `MYSQL_DATABASE_URL` atau `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, dan `MYSQL_DATABASE`. Saat PostgreSQL maupun MySQL aktif, PostgreSQL menjadi snapshot writer setelah sinkronisasi startup berhasil. File lokal tetap menjadi fallback sementara koneksi tidak tersedia.

Verifikasi endpoint `/api/status`: `jsonPersistence.backend` harus menunjukkan backend yang aktif dan `jsonPersistence.connected` harus `true`; lalu uji perubahan fitur dan pemulihan setelah restart.

## Snapshot MySQL opsional (konfigurasi)

`MYSQL_DATABASE_URL` mengaktifkan snapshot MySQL untuk penyimpanan fitur JSON: economy, moderation, gaming, social, konfigurasi server, reminders, memori AI, dan statistik invite. Untuk HOKAS built-in MySQL, alternatifnya isi `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, dan `MYSQL_DATABASE`; host default HOKAS adalah `127.0.0.1` dan port `3306`. Saat startup, data lokal yang lebih baru disalin ke MySQL; snapshot MySQL yang lebih baru dipulihkan ke disk setelah salinan lokal dibuat di `data/backups/`. Tiap penulisan lokal dijadwalkan untuk disalin ke MySQL. File lokal tetap menjadi fallback bila koneksi tidak tersedia.

Tambahkan kredensial MySQL sebagai secret environment pada hosting; jangan masukkan ke source, chat, atau log. Perubahan kode perlu ter-deploy sebelum endpoint status melaporkan backend snapshot.
