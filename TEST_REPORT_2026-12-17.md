# KUNCI BOT — Laporan Pengujian

Tanggal: 17 Desember 2026  
Build live: `93012f6` · Application ID existing: `1545636382318272552`

## Pemeriksaan live terbaru

PowerShell live smoke pada 14:06–14:17 UTC berhasil:

- `/healthz`: `ok=true`, `botReady=true`; `/api/status`: bot siap pada satu guild, 67 commands, PostgreSQL tersambung, Message Content Intent `true`, OpenRouter dan knowledge base terkonfigurasi.
- Discord REST registration: `ok=true`, 67 global, 0 guild. `/api/commands`: 67 nama unik, tepat satu `/ask` dengan deskripsi KUNCI terbaru dan satu `/gif` dengan deskripsi keyless.
- `/terms-of-service` dan `/privacy-policy`: HTTP 200 dengan judul yang diharapkan.
- Tanpa sesi, GET `/api/dashboard`, `/api/staff`, `/api/metrics`, dan POST `/api/ai/test`: seluruhnya HTTP 401.
- Identitas aplikasi yang live cocok dengan Application ID existing. Tidak ada token atau secret yang dibaca/dicetak.

Cek status live ulang 14:32 UTC mengonfirmasi build `4a39a07`, bot ready, 67 command unik (67 global/0 guild), Message Content Intent aktif, PostgreSQL connected, dan OpenRouter terkonfigurasi. Penghitung agregat runtime menunjukkan 1 request AI sukses, 0 gagal. Pemilik melaporkan `/ask` berfungsi; penghitung tersebut tidak memuat prompt dan tidak dapat mengaitkan request ke command tertentu.

Sesudah push `93012f6`, startup sempat menampilkan `botReady=false`/DB belum tersambung dan satu request policy timeout. Beberapa detik kemudian status pulih: bot ready, command registration sukses, database connected, dan intent aktif. Smoke ulang 14:40–14:41 lulus: 67 command unik (67 global/0 guild), `/ask` dan `/gif` tepat satu masing-masing, ToS/Privacy 200, serta GET dashboard/staf/metrics dan POST AI test tanpa sesi seluruhnya 401. Penghitung AI ter-reset setelah restart; `/ask` belum diulang pada build baru.

`npm run smoke:live` melalui Node gagal `UND_ERR_CONNECT_TIMEOUT` ke host HOKAS pada percobaan ini. PowerShell berhasil memeriksa endpoint yang sama, tetapi kegagalan jalur Node tetap dicatat.

## Pemeriksaan lokal terbaru

- `npm test`: **106/106 lulus**, 0 gagal.
- Regression test dashboard memastikan kartu Achievements baru hanya menghitung XP/koin guild saat ini; kode tampil pada build live `93012f6`. Dashboard terautentikasi belum bisa diperiksa.
- `npm audit --omit=dev --json`: 0 advisory untuk 49 dependency produksi.
- `npm ls pg pg-protocol --depth=1`: `pg@8.23.1` memakai `pg-protocol@1.16.1`; registry npm masih menunjukkan versi tersebut sebagai terbaru pada pemeriksaan ini.
- CVE-2026-142201 menyebut rentang tersebut terdampak; belum ada rilis perbaikan vendor yang tersedia. Hasil `npm audit` 0 tidak menghapus risiko ini. Kode menolak NUL literal dan encoded di `DATABASE_URL`; itu mitigasi input lokal, bukan pengganti patch dependency.
- `git diff --check` dijalankan setelah pembaruan laporan dan lulus.

## Bukti AI terdahulu dan batasnya

- Pemilik melaporkan mencoba `/ask` di aplikasi Discord dan command berfungsi. Ini bukti live dari pengujian pemilik, tetapi respons tidak terekam di log/screenshot yang tersedia untuk pemeriksaan independen.
- OpenRouter free router pernah menghasilkan teks kosong ketika token habis untuk reasoning. `reasoning_effort: minimal` dan batas 2.048 token pernah menghasilkan jawaban kontrol `4`; panggilan lain ke model gratis pernah menerima HTTP 429.
- Model fallback gratis Nemotron pernah menjawab `4` secara langsung. Jalur fallback di aplikasi memiliki mock regression test, tetapi belum terbukti terpicu di runtime production.
- Dashboard provider test sebelumnya sukses sebelum deploy; itu tidak membuktikan UI pasca-deploy maupun command `/ask` pada build sekarang.
- Tes kontrol langsung ke OpenRouter memakai prompt tetap berhasil via PowerShell pada 14:26 UTC dalam 1,7 detik dan menghasilkan teks; tidak ada isi jawaban atau kunci yang dicetak. Node `fetch` lokal timeout saat menyambung langsung ke OpenRouter. Ini membuktikan kontrol lokal dapat menjawab, bukan bahwa environment HOKAS memakai kunci yang sama.
- Pengecekan read-only token Discord dari environment lokal mendapat HTTP 401. Token tidak dicetak atau diubah. HOKAS `/api/status` pada waktu itu tetap menyatakan bot ready; hasil lokal ini tidak membuktikan token production gagal.

## Acceptance yang belum terbukti

- Uji `/ask` ulang pada build `93012f6`, uji memory/privacy live, dan pemicu fallback provider di production. Pemilik melaporkan `/ask` berfungsi sebelum deploy; jawaban tidak terekam.
- Alur join/leave, auto-role dan verification, self-role button, XP/reward dan achievement; tindakan moderation; ticket/report; reminder/event/giveaway; aksi ekonomi; dan konfigurasi staf secara end-to-end.
- Uji dashboard terautentikasi pasca-deploy. Endpoint tanpa sesi yang merespons 401 hanya membuktikan perlindungan akses anonim.
- Kesamaan payload PostgreSQL dengan file produksi, restore produksi, backup tingkat penyedia, serta keberlanjutan uptime HOKAS gratis.
- Persetujuan komunitas terhadap fakta MGL/AMK+69 dan tampilan akhir Discovery/command picker pada klien Discord.

Tes unit, health check, dan smoke tidak membuktikan acceptance seluruh fitur. Status master task **belum selesai**.

---

## Addendum 22:50 WIB (15:50 UTC) — build `339c058`

- **Perbaikan crash DB**: `pg.Pool` diberi listener `'error'` (`attachPoolErrorHandler`), `markDatabaseConnected()` dipanggil saat snapshot PostgreSQL sukses, listener error client Discord + `uncaughtException`, dan 2 tes regresi di `test/database-resilience.test.js`.
- **Suite lokal**: `node --test test/*.test.js` → **108/108 lulus**.
- **Deploy**: commit `339c058` di-push ke `origin/codex/kunci-bot-upgrade-20261216` dan di-pull lewat panel HOKAS. Live: `/healthz` ok, `buildSha=339c058`, `botReady=true`, 67 command (67 global/0 guild), `intents.messageContent=true`, DB connected, `jsonPersistence.backend=postgresql`, 7 snapshot.
- **Verifikasi perbaikan**: ketika PostgreSQL timeout lagi sekitar 22:47 WIB (`jsonPersistence.connected=false`), proses tetap hidup (penghitung `aiUsage` tetap 4 sejak start) dan pulih ke `connected=true` tanpa restart.
- **Acceptance live baru** (rincian di `LIVE_ACCEPTANCE_2026-12-17.md`): `/explain`, `/translate`, `/summarize` (fallback saat `invalid_response`), `/forgetme`, `/memory disable|enable`, `/birthday set|list` (KUNCI BOT), `/remind` + DM aktual, `/lfg create|join|leave|close`, `/squad create|leave|join`, `/scrim create|register|close`, `/event create|list`, `/tournament create|register`, `/randomteam`, `/ticket create|close`, `/report`, `/reports list|resolve`, `/warnings`, `/giveaway` end-to-end (sudah tercatat sebelumnya), dashboard OAuth ulang (`/api/dashboard` 200, build `339c058`), Developer Portal (Message Content Intent tercentang; Discovery Settings memuat `/ask` terbaru).
- **Timeout interaksi non-fatal**: `/event create`, `/ticket create`, `/reports resolve` sempat dibalas `Unknown interaction` saat jaringan/DB HOKAS timeout, tetapi operasinya tetap tersimpan (event ada di `/event list`; channel ticket dibuat dan bisa ditutup; laporan ter-resolve dan hilang dari daftar terbuka).
- **Tes live yang belum dilakukan**: `/rolepanel`/`/selfrole` (tidak ada role `self-`), `/addemoji`, `/role add|remove`, moderasi destruktif (`warn/timeout/kick/ban`) ke member asli, `/buy`/`/use`/`/transfer`, pemicu starboard 5 reaksi, pengingat event H-10, dan kategori aset emoji/sticker.
- **Cakupan akhir**: seluruh command inti dan alur utama sudah teruji live atau unit test; sisa gap adalah item yang sengaja tidak dilakukan ke data/member asli, konten resmi MGL/AMK+69 yang belum tersedia, ekivalensi/restore payload PostgreSQL, backup premium HOKAS, dan stabilitas jangka panjang host gratis.
- **Deploy akhir `0feb43d`** (push dokumen memicu auto-deploy): boot 502 ±35 detik lalu pulih; `ready=true`, DB connected, `jsonPersistence` 7 snapshot direstore, 67 command global, `/ping` live `Pong! 180ms`, `/healthz` `/terms` `/privacy` 200.

---

## Addendum 23:23 WIB (16:23 UTC) — build `3b9f165` (defer reply) + penutupan gap live

- **Perubahan kode**: `await interaction.deferReply()` + `editReply()` untuk `/role add|remove`, `/selfrole`, `/rolepanel`, `/ticket create` di `src/index.js` (commit `3b9f165`, 12 insertions / 7 deletions).
- **Suite lokal**: `node --check src/index.js` lulus; `node --test test/*.test.js` → **108/108 lulus, 0 gagal**.
- **Deploy**: push `3b9f165` memicu auto-deploy HOKAS; 502 sekitar 30 detik saat boot (23:10:45–23:11:06), lalu `buildSha=3b9f165, botReady=true, db=true, jp=true, snaps=7` pada 23:11:17 WIB. Smoke akhir 23:23 WIB: `ready=True, db=True, jp=True, snaps=7`.
- **Hasil live baru** (rincian di `LIVE_ACCEPTANCE_2026-12-17.md`):
  - Role uji `self-tes`: `/selfrole` toggle tambah/lepas, `/role add` & `/role remove`, `/rolepanel` + klik tombol toggle lepas/tambah, `/levelrole set|list|remove` — semua sukses; role uji kemudian dihapus dan `/api/config/options` bersih kembali.
  - Ekonomi jalur sukses penuh: `/work` +50 (saldo 275), `/transfer` 10 ke KUNCI BOT (saldo 265), `/buy item:xp-scroll` (saldo 15), `/use item:XP Scroll` (+100 XP, Level 2), `/inventory` kosong, `/balance` 15, `/rank` Level 2 XP 146/200. Jalur gagal: self-transfer, saldo kurang, item tidak dimiliki, cooldown work.
  - Moderasi ringan: `/warn` ke owner → "Total: 1"; `/warnings` menampilkan peringatan tersebut; `/timeout` ke owner ditolak guard "Target tidak bisa diberi timeout oleh bot"; dashboard `POST /api/staff/roles` & `/api/staff/moderation` ke diri sendiri → 403 (`self_role_change_forbidden`, `self_action_forbidden`).
  - Regresi `/ticket create` + `/ticket close` pada build baru dengan defer → sukses (channel `ticket-marvel01664-tes-defer-tiket` dibuat lalu dihapus).
- **Stabilitas**: sekitar 23:18 WIB `jsonPersistence.connected=false` (`Connection terminated due to connection timeout`); `/work` 23:17 sempat dibalas `The application did not respond` tetapi coin tetap bertambah (225 → 275); status pulih sendiri 23:23 WIB (`connected=true, snaps=7`) tanpa restart dan tanpa crash.
- **Gap tersisa** (jujur): moderasi destruktif nyata (`timeout`/`kick`/`ban`) ke member asli, starboard 5 reaksi ❤️ dari 5 akun, `/addemoji`, filter kategori emoji/sticker, pengingat event H-10, auto-assign role reward saat naik level, reset `/memory`, event join/leave, konten resmi MGL/AMK+69, ekivalensi payload PostgreSQL/restore penuh, backup premium HOKAS & perpanjangan timer free tier (perlu tindakan pemilik; tampilan terakhir 23:09 WIB: tersisa 31:55:41, perkiraan habis ~07:05 WIB 18 Des 2026), pemisahan role verifikasi, dan latensi host saat hiccup total.
- **Catatan sesi**: tab HOKAS di browser operator sudah tertutup/berakhir sesi (redirect Sign In), sehingga timer HOKAS tidak dapat dicek ulang dari sesi ini.
- **Status master task**: seluruh item yang dapat dikerjakan operator sudah selesai dan terverifikasi live; status "100% tanpa catatan" tidak diklaim karena gap di atas.
