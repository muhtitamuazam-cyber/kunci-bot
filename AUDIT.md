# KUNCI BOT — Audit Existing dan Status Implementasi

Pemeriksaan live: 17 Desember 2026, 14:06–14:41 UTC; provider/token kontrol lokal: 14:26 UTC
Status: fondasi aplikasi aktif; acceptance master task belum lengkap.

## Kondisi awal dan arsitektur

- Discord Application ID existing `1545636382318272552` dipertahankan. Tidak ada bot, application, token, atau database baru yang dibuat.
- Node.js ES modules dengan Discord.js v14; 67 slash command; dashboard HTTP dengan Discord OAuth2; fitur memakai file JSON dan snapshot PostgreSQL.
- Service existing berjalan di HOKAS. Secret tetap berada di environment host dan tidak dibaca untuk laporan ini.
- OpenRouter `openrouter/free` melayani AI. GIF search menggunakan provider tanpa key dengan fallback, keduanya best effort.
- Message Content Intent sudah aktif di Discord dan resolved client runtime. Handler menggunakannya untuk moderasi pesan dan XP; pesan tidak disimpan oleh handler tersebut.

## Bukti kondisi live

Diambil dari HOKAS pada 17 Desember 2026 pukul 14:06–14:17 UTC:

- `/healthz`: `ok=true`, `botReady=true`. `/api/status`: build `4a39a07`, aplikasi existing, bot ready di satu guild.
- Discord REST registration: `ok=true`, 67 global commands, 0 guild commands. `/api/commands` berisi 67 nama unik, tepat satu `/ask` dengan deskripsi terbaru, dan satu `/gif` dengan deskripsi keyless.
- Message Content Intent `true`; PostgreSQL connected `true`; knowledge base dan OpenRouter terkonfigurasi.
- `/terms-of-service` dan `/privacy-policy`: HTTP 200. Endpoint dashboard/staf/metrics dan POST AI test mengembalikan 401 tanpa sesi.
- PowerShell full HTTP smoke berhasil. `npm run smoke:live` berbasis Node gagal karena `UND_ERR_CONNECT_TIMEOUT` ke HOKAS pada pemeriksaan ini; itu kegagalan jalur koneksi Node dari workstation, bukan hasil smoke yang lulus.
- Prompt kontrol OpenRouter tetap berhasil via PowerShell dalam 1,7 detik pada 14:26 UTC, tanpa menampilkan jawaban atau kunci. Token Discord lokal ditolak HTTP 401; tidak dirotasi atau diubah. HOKAS tetap melaporkan `botReady=true`, jadi uji lokal itu tidak membuktikan status token hosting.
- `npm test`: 106/106 lulus. `npm audit --omit=dev --json`: 0 advisory untuk 49 dependency produksi.

Cek runtime ulang 14:32 UTC pada build `4a39a07`: 67 command unik, PostgreSQL dan Message Content Intent aktif. Penghitung agregat menunjukkan 1 request AI berhasil, 0 gagal. Pemilik melaporkan menjalankan `/ask`; isi prompt/jawaban tidak diambil.

Build `93012f6` dipush dan terdeploy pukul 14:40 UTC. Smoke pascadeploy: bot ready, 67 nama unik, 67 global/0 guild, DB tersambung, intent aktif, kedua halaman kebijakan 200, dan endpoint privat menolak tanpa sesi (401). Dashboard Achievements sudah ikut terdeploy; tampilan terautentikasi belum dibaca karena akses UI sesi tidak tersedia.

## Cakupan fitur di repository

Kode memiliki modul slash command dan dashboard untuk AI, member/role, leveling dan achievement, emoji/sticker, sosial, gaming/event, moderasi, ekonomi virtual, ticket/report staf, konfigurasi, serta analytics. Tes lokal memeriksa schema/izin command, persistensi, privasi AI, recovery snapshot simulasi, dan sebagian alur fitur.

Perubahan terbaru menambah kartu dashboard **Achievements** dengan total badge per guild (diturunkan dari XP/koin, tanpa memaparkan user ID). Regression test memverifikasi scope guild; `npm test` 106/106 lulus; build `93012f6` terdeploy. Tampilan kartu lewat sesi dashboard staf dan acceptance produksi fitur lain tetap belum diverifikasi.

Keberadaan modul dan kelulusan unit test bukan bukti semua alur Discord berjalan end-to-end. Rincian per area dan bukti yang diperlukan dicatat di [REQUIREMENTS_MATRIX.md](REQUIREMENTS_MATRIX.md); hasil uji terkini ada di [TEST_REPORT_2026-12-17.md](TEST_REPORT_2026-12-17.md).

## Bug, risiko, dan batasan

- Free router AI dapat menghasilkan jawaban kosong atau rate limit. Kode mengatur reasoning minimal, memberi ruang output, dan mencoba satu model gratis fallback bila respons utama kosong; fallback production belum terpicu pada uji yang ada.
- `pg@8.23.1` membawa `pg-protocol@1.16.1`, rentang yang disebut terdampak [CVE-2026-142201](https://bugzilla.redhat.com/show_bug.cgi?id=CVE-2026-142201). `npm audit` saat ini tidak melaporkannya dan registry masih menunjukkan versi tersebut sebagai terbaru; belum ada versi vendor perbaikan yang tersedia pada pengecekan ini. `DATABASE_URL` lokal menolak NUL literal/encoded sebagai mitigasi input. Ini bukan pengganti patch upstream.
- HOKAS free tier memerlukan perpanjangan berkala oleh pemilik; uptime jangka panjang tidak terjamin. Node smoke timeout berulang, meski PowerShell dapat mencapai endpoint yang sama.
- Backup lokal dan snapshot PostgreSQL tersedia, tetapi ekuivalensi isi payload production dan prosedur backup/provider recovery belum diverifikasi.

## Acceptance yang masih diperlukan

1. Pemilik melaporkan `/ask` sudah dijalankan dan berfungsi di Discord; simpan bukti hasil jawaban dan uji `/memory`/privasi. Pemicu fallback provider production masih perlu dibuktikan atau dipantau saat respons kosong.
2. Uji alur member join/leave, verification, auto-role, self-role button, XP/level/reward, dan achievement di server existing dengan akun uji.
3. Uji emoji, moderasi (termasuk tindakan berizin), ticket, laporan, event/reminder, giveaway, LFG/squad/scrim, dan ekonomi secara end-to-end. Jangan memicu ban/perubahan anggota nyata sebagai uji.
4. Login staf dan verifikasi kontrol dashboard setelah deployment; endpoint privat tanpa sesi sudah terbukti menolak akses.
5. Verifikasi backup dan recovery dengan data uji yang dapat dipulihkan; jangan membaca/menyalin payload anggota tanpa kebutuhan.
6. Minta staff menyetujui fakta komunitas MGL dan AMK+69 sebelum menambahkannya ke knowledge base. Pastikan Discovery listing dan teks command di klien Discord sudah terbarui.

## Rencana lanjutan

Lanjutkan acceptance pada aplikasi/server existing. Pertahankan identitas, token, konfigurasi, dan data produksi. Jangan mengklaim 100% sampai setiap baris acceptance memiliki bukti langsung yang sesuai. Saat ini kode stabil pada automated suite, tetapi master task tetap berstatus **belum selesai**.
