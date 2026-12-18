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

## Keputusan hosting: tetap di HOKAS free

KUNCI BOT tetap berjalan di **HOKAS free plan ($0)** dengan Application ID existing `1545636382318272552`. VPS tidak dibeli dan tidak ada migrasi; tidak ada bot, application, token, database, atau server Discord baru. Database PostgreSQL existing bersifat remote, jadi data fitur tetap aman walau container HOKAS berhenti.

Tradeoff paket free: timer uptime harus diperpanjang pemilik lewat verifikasi cepat di dashboard HOKAS (opsi +12/+24 jam, masing-masing sekali per 24 jam). Jika timer habis, container berhenti; ketentuan HOKAS menyebut container yang berhenti 3 hari dapat dihapus otomatis. **Perpanjangan timer hanya bisa dilakukan pemilik akun HOKAS** karena assistant tidak memiliki akses panel. Upgrade termurah ke selalu-on adalah paket Starter ($1/bulan); checkout berbayar sebelumnya terblokir geo (`ACCESS TO THIS PAGE IS RESTRICTED`), jadi pemilik dapat menghubungi support HOKAS bila menginginkan jalur berbayar.

Runbook dan script VPS di [VPS_MIGRATION.md](VPS_MIGRATION.md) disimpan sebagai **fallback opsional / ditunda**, bukan rencana aktif. Jangan jalankan `npm test` di direktori produksi karena test menulis ke `data/`; gunakan salinan sementara/isolasi atau `deploy/test-isolated.sh` di VPS.

## Status verifikasi

### Snapshot terkini — 2026-12-18

Hosting aktif: **HOKAS free** (`https://kunci-bot-762ce3.subhub.tr`), build kode terverifikasi live **`17ec6a0`** (68 global slash commands, bot ready, existing Application ID `1545636382318272552`, PostgreSQL/JSON persistence connected dengan 7 snapshot, Message Content Intent aktif, OpenRouter free model, knowledge base aktif, satu guild ZEPETO feed; `npm run smoke:live` exit 0; `/terms-of-service` & `/privacy-policy` HTTP 200). Pembaruan pada branch `codex/kunci-bot-upgrade-20261216` menambahkan `/memory reset` (hapus riwayat tanpa mengubah preferensi opt-out), mengekstrak logika auto-assign level reward ke `src/level-rewards.js` agar dapat diuji, dan menyelaraskan dokumentasi dengan keputusan **tetap di HOKAS free**; VPS kit menjadi fallback opsional. Suite terisolasi **125/125 lulus**; `npm audit --omit=dev` 0 advisory. Tampilan dashboard juga diperbarui di `src/dashboard-ui.js` (landing page publik dengan login Discord, sidebar navigasi, kartu statistik live, kartu modul berwarna, form/console lebih rapi, dan layout responsif) dengan 3 unit test UI baru. Detail bukti live ada di [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md) dan status akhir di [STATUS_AKHIR_2026-12-18.md](STATUS_AKHIR_2026-12-18.md). Uji provider pascadeploy lewat OAuth dashboard sudah lulus live pada 18 Des 2026 ~05:53 UTC (“Provider merespons · 1830 ms”). Batasan yang belum bisa diverifikasi live: perpanjangan timer HOKAS oleh pemilik (panel menunjukkan sisa timer 35:53:45 dan opsi +12/+24 jam dapat dicoba lagi setelah 18:43), aksi multi-user/destruktif nyata (starboard 5 akun ⭐, moderasi `/timeout|kick|ban`, `/addemoji`), event join/leave nyata, pengingat event H-10 live, auto-assign level reward live, filter kategori aset, `/memory reset` live, konten resmi MGL/AMK+69, serta ekivalensi payload/backup provider PostgreSQL. Audit server Discord juga belum lengkap; lihat [SERVER_AUDIT.md](SERVER_AUDIT.md). Paragraf bertanggal di bawah adalah snapshot historis yang build/jumlah command-nya sudah dilampaui bagian ini.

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
