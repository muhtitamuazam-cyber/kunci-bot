# KUNCI BOT — Live Acceptance 2026-12-17 (post-deploy `93012f6`)

Uji live dilakukan oleh operator lewat sesi browser pemilik server (+KUNCI+ OFFICIAL,
guild `1507017917324333137`, kanal privat `#supporter-chat`) dan dashboard terautentikasi
sebagai `+KUNCI+FREEMASON`. Semua hasil di bawah adalah pengamatan langsung, bukan klaim.

## Hasil slash command live (build `93012f6`)

| Command | Hasil live |
|---|---|
| `/help` | Balasan daftar lengkap 67 command per kategori |
| `/ping` | `Pong! 186ms` |
| `/ask` | Jawaban AI grounded: pengetahuan umum dijawab; fakta komunitas tidak ada di KB diarahkan ke staff |
| `/chat` | Jawaban AI memperkenalkan diri sebagai asisten KUNCI BOT |
| `/serverinfo` | `+KUNCI+ OFFICIAL — Member: 1175 — ID: 1507017917324333137` |
| `/serverstats` | Member 1175, Role 20, Channel 18, Emoji 0, Sticker 5 |
| `/verify` | Ephemeral: "Kamu berhasil diverifikasi dengan role @+KUNCI+ Member." |
| `/daily` | +100 KUNCI Coin (saldo 100) |
| `/balance` | 100 coin, lalu 150 coin setelah `/work` |
| `/work` | +50 KUNCI Coin (saldo 150) |
| `/claim` | Cooldown: "Bonus sudah diklaim. Coba lagi dalam 24 jam." |
| `/rank` | Level 1, XP 19/100 (naik jadi XP 44 setelah klaim mission) |
| `/achievements` | "Belum ada achievement..." (benar, belum ada threshold tercapai) |
| `/shop` | `xp-scroll — XP Scroll (+100 XP): 250 KUNCI Coin` |
| `/inventory` | Kosong |
| `/leaderboard` | Daftar peringkat member guild (7 akun ter-track) |
| `/auditlog` | Menampilkan `verification_completed`, `dashboard_config_updated`, dll. |
| `/invites` | 0 member terdeteksi |
| `/gif query:cute cat` | URL GIF GifSnap + `Sumber: tenor` |
| `/meme` | URL gambar meme (Reddit) |
| `/emojilist` | "Belum ada emoji custom di server ini." |
| `/randomsticker` | Mengirim sticker server |
| `/memory status` | "Penyimpanan riwayat AI aktif..." (ephemeral) |
| `/lfg list` | "Belum ada posting LFG." |
| `/squad list` | "Belum ada squad terbuka." |
| `/scrim list` | "Belum ada scrim mendatang yang terbuka." |
| `/event list` | "Belum ada event." |
| `/tournament list` | "Belum ada turnamen." |
| `/mission status` | Daily mission progress 3/3, reward 75 coin + 25 XP |
| `/mission claim` | +75 coin +25 XP (saldo 225) |
| `/autorole status` | Auto-role aktif: @+KUNCI+ Member |
| `/verification status` | Role verifikasi: @+KUNCI+ Member |
| `/starboard status` | Kanal starboard: starboard |
| `/poll` | Polling KUNCI BOT: "Polling oleh @+K+Mimin`HD — Apakah KUNCI keren? Ya / Tidak" (entri picker ke-2; entri teratas milik Carl-bot) |
| `/quote` | Kutipan dengan atribusi penulis |
| `/suggest` | Saran terkirim ke kanal |
| `/avatar` | Mengirim avatar |
| `/banner` | "Member ... belum memiliki banner profil." |
| `/profile` | Profil lengkap: join date, level, XP, coin |
| `/userinfo` | ID + tanggal akun dibuat |
| `/memberstats` | Statistik join/umur akun/role |
| `/reports list` | "Tidak ada laporan terbuka." |
| `/levelrole list` | "Belum ada role reward level." |
| `/remind` | "Kamu tidak punya pengingat aktif..." |
| `/giveaway minutes:2 prize:"Tes hadiah non-uang"` | Giveaway dibuat; reaction 🎉 masuk (2 reaction); di akhir: "Selamat @+K+Mimin`HD! Kamu memenangkan Tes hadiah non-uang." |

## Dashboard terautentikasi (OAuth Discord)

- `GET /api/dashboard` 200 — user `+KUNCI+FREEMASON`, guild `1507017917324333137`;
  ringkasan modul: Member 1175, Leveling 7 tracked / 125 XP, Achievements 7 tracked /
  `badgeCounts` first-level 0 / veteran 0 / coin-collector 0, Economy 7 akun, dll.
- `GET /api/staff`, `/api/metrics`, `/api/me` 200 dengan sesi; 401 tanpa sesi (diuji terpisah).
- `POST /api/ai/test` (auth) → `configured:true, ok:true, latencyMs:2697`.
- `GET /api/config` → `verificationRoleId:null` sebelum perbaikan;
  `POST /api/config {"verificationRoleId":"1507261290450522243"}` → `ok:true, audited:true`.
  Setelahnya `verificationRoleConfigured:true`; audit trail mencatat
  `dashboard_config_updated` dan `verification_completed`.
- `GET /api/config/options` → 2 role assignable: `+KUNCI+ Member`, `+KUNCI+ Staff`;
  15 channel.

## Insiden hosting yang teramati (17 Des 2026, ~22:03–22:25 WIB)

- Service HOKAS sempat 502 berulang. Console HOKAS menunjukkan:
  `database_init_error Connection terminated due to connection timeout`,
  `json_snapshot_persist_error Connection terminated due to connection timeout`,
  lalu `interaction_error DiscordAPIError[10062]: Unknown interaction` untuk command yang
  terkirim saat DB timeout (interaksi >3 detik).
- Restart via panel HOKAS sempat tidak efektif; **Stop → Start** memulihkan service.
- Setelah pulih: `ready=True, db=True, jsonPersistence connected, 4 snapshot, 67 command`.
- Akibatnya, beberapa command yang dikirim saat jendela gangguan sempat dibalas
  "The application did not respond", lalu sukses saat diulang setelah service pulih
  (`/balance`, `/work`, `/event list`, `/tournament list`, `/mission status`).
- Ini menunjukkan ketergantungan pada koneksi PostgreSQL dari host HOKAS masih flaky;
  perlu penanganan (mis. defer reply untuk semua command atau retry DB lebih agresif).

## Gap yang masih tersisa

- Verifikasi role: `verificationRoleId` diset ke `+KUNCI+ Member` (sama dengan `autoRoleId`)
  atas keputusan pemilik — berfungsi, tetapi belum membedakan member terverifikasi.
- Command yang belum diuji live: `/translate`, `/summarize`, `/explain`, `/forgetme`,
  `/memory disable/enable`, `/rolepanel` + tombol self-role, `/selfrole`, `/role add/remove`,
  `/addemoji`, `/sticker` per kategori, `/emoji`, `/randomemoji`, `/birthday set`,
  `/remind` dengan pengiriman aktual, `/ticket create/close`, `/report`, `/reports resolve`,
  `/warn`, `/warnings`, `/timeout`, `/kick`, `/ban`, `/lfg|squad|scrim|event|tournament`
  mutasi (create/join/close/register), `/randomteam`, `/buy`/`/use`/`/transfer`,
  `/ask` kedua dengan pertanyaan komunitas yang ada di KB.
- Moderasi sengaja tidak dijalankan terhadap member asli.
- Konten MGL/AMK+69 belum ada di knowledge base (butuh data resmi dari pemilik).
- Kesamaan payload PostgreSQL dengan file produksi, restore produksi, backup tingkat
  penyedia (HOKAS premium), dan uptime jangka panjang belum terbukti.
- Commit dokumentasi `6292fbe` masih lokal (ahead 1), belum di-push ke GitHub.
