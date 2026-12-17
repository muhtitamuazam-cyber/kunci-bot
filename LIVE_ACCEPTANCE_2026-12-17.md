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
- Commit dokumentasi `6292fbe` dan `bcfc5bc` sudah di-push bersama perbaikan `339c058`; live sekarang build `339c058`.

## Tindak lanjut build `339c058` (perbaikan crash PostgreSQL)

- Akar masalah 502 berulang: `pg.Pool` tanpa listener `'error'` → event error koneksi idle menjadi uncaught exception dan proses mati. Diperbaiki di `src/database.js`, `src/json-persistence.js`, `src/index.js`, dengan 2 tes regresi baru (`test/database-resilience.test.js`). Suite lokal: **108/108 lulus**.
- Deploy `339c058` lewat panel HOKAS (push GitHub + Pull now) sukses; smoke pascadeploy: `/healthz` ok, `buildSha=339c058`, `botReady=true`, 67 command global, DB connected, `jsonPersistence` connected.
- Saat koneksi PostgreSQL kembali timeout sekitar 22:47 WIB (`jsonPersistence.connected=false`, `lastError=Connection terminated due to connection timeout`), proses **tidak mati**: penghitung `aiUsage` tetap sama sejak start dan status pulih sendiri menjadi `connected=true` dengan 7 snapshot tanpa restart. Ini membuktikan perbaikan crash bekerja.

### Hasil live tambahan di build `339c058`

| Command / aksi | Hasil live |
|---|---|
| `/explain topic:fotosintesis` | Jawaban lengkap bahasa Indonesia |
| `/explain topic:gravitasi` | Jawaban lengkap; `aiUsage` mencatat sukses |
| `/translate text:... language:English` | "Terjemahan: Good morning, hope you're having a nice day." |
| `/summarize text:...` | Sempat gagal `invalid_response` dari OpenRouter; bot membalas "AI sedang tidak tersedia. Coba lagi nanti." dengan benar |
| `/forgetme` | "Semua riwayat AI kamu di server mana pun sudah dihapus." |
| `/memory disable` lalu `/memory enable` | Dimatikan + riwayat dihapus, lalu diaktifkan kembali |
| `/birthday set 12-25` | "Ulang tahun kamu disimpan: 12-25." (dipilih manual entri KUNCI BOT di picker karena Carl-bot juga punya `/birthday`) |
| `/birthday list` (KUNCI BOT) | "@K+Mimin`HD — 12-25" |
| `/remind minutes:1 message:Tes pengingat dari KUNCI BOT` | Pengingat disetel; setelah ±1 menit DM KUNCI BOT terkirim (terlihat "KUNCI BOT, 1 unread message") dan `/remind` berikutnya menunjukkan tidak ada pengingat aktif |
| `/lfg create game:Mobile Legends details:Mabar santai 5 menit` | LFG dibuat (ID `1797521974264`) |
| `/lfg join` → `/lfg leave` → `/lfg close` | "Minat kamu dicatat...", "Minat kamu sudah dibatalkan.", "Posting LFG kamu ditutup." |
| `/squad create name:Tim Uji game:Mobile Legends` | Squad dibuat, kapasitas 5, ID `1797522025147-cbw5u8` |
| `/squad leave` (owner) lalu `/squad join` | Leave owner menutup squad; join ditolak "Squad sudah ditutup." |
| `/scrim create name:Scrim Uji game:Mobile Legends time:2026-12-18T12:00:00Z` | Scrim dibuat (ID `1797522068780`) |
| `/scrim register` → `/scrim close` | Terdaftar (1/10) lalu ditutup |
| `/event create name:Event Uji time:2026-12-18T13:00:00Z` | Event tersimpan dan tampil di `/event list`; balasan interaksi sempat `Unknown interaction` karena latensi jaringan |
| `/tournament create name:Turnamen Uji game:Mobile Legends time:2026-12-18T14:00:00Z` | Turnamen dibuat (ID `1797522179686`) |
| `/tournament register 1797522179686` | "Kamu terdaftar di Turnamen Uji." |
| `/randomteam members:... size:2` | Terbagi menjadi Tim 1 dan Tim 2 |
| `/ticket create subject:Tes tiket otomatis` | Channel privat `ticket-marvel01664-tes-tiket-otomatis` dibuat + pesan pembuka terkirim; balasan ephemeral create sempat timeout |
| `/ticket close` di channel ticket | "Ticket akan dihapus dalam 5 detik." Channel terhapus dan Discord mengalihkan ke channel lain |
| `/report member:@self reason:Tes laporan otomatis dari owner` | Laporan #1797522397334 diteruskan ke staff |
| `/reports list` | Menampilkan laporan #1797522397334 |
| `/reports resolve id:1797522397334` | Laporan selesai (daftar laporan terbuka berikutnya kosong); balasan sempat timeout saat DB timeout |
| `/warnings member:@self` | "@K+Mimin`HD belum memiliki peringatan." |
| Dashboard OAuth ulang | Login `+KUNCI+FREEMASON` sukses; `/api/dashboard` 200; halaman `/dashboard` menampilkan build `339c058`, 67 command, 11 modul |
| Developer Portal | Presence Intent, Server Members Intent, Message Content Intent tercentang; Discovery Settings Summary/Expanded Description memuat `/ask` terbaru |

### Catatan stabilitas

- Timeout balasan `/event create`, `/ticket create`, dan `/reports resolve` terjadi saat koneksi PostgreSQL dari HOKAS timeout; operasi intinya tetap selesai. Ini keterbatasan latensi host free tier, bukan crash (proses tetap hidup).
- `jsonPersistence` saat akhir verifikasi: `connected=true`, `backend=postgresql`, `snapshots=7`.
- `aiUsage`: 4 request, 3 sukses, 1 gagal (`invalid_response`).

## Deploy akhir build `0feb43d` (dokumen acceptance)

- Push commit dokumen `0feb43d` memicu auto-deploy HOKAS (±22:52–22:55 WIB): build live `0feb43d`, kode identik `339c058`.
- Saat boot sempat 502 ±35 detik; setelahnya `botReady=true`, DB connected, `jsonPersistence` connected dengan **7 snapshot direstore**, 67 command global, intent aktif.
- Smoke akhir: `/healthz`, `/terms`, `/privacy` HTTP 200; live `/ping` → `Pong! 180ms`.
