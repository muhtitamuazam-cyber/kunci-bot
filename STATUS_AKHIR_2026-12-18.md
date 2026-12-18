# KUNCI BOT — Status Akhir Iterasi 2026-12-18 (HOKAS Free)

## Keputusan hosting

- **KUNCI BOT tetap berjalan di HOKAS free plan ($0)** di `https://kunci-bot-762ce3.subhub.tr` dengan Application ID existing `1545636382318272552`, token existing, database PostgreSQL existing, konfigurasi, role, dan server Discord `+KUNCI+ OFFICIAL` yang sama.
- Tidak ada VPS yang dibeli, tidak ada migrasi, dan tidak ada bot/application/server baru.
- Runbook VPS di [VPS_MIGRATION.md](VPS_MIGRATION.md) beserta script `deploy/*` disimpan sebagai **fallback opsional/ditunda**, bukan rencana aktif.
- Konsekuensi HOKAS free: pemilik harus memperpanjang timer uptime secara berkala lewat verifikasi di dashboard HOKAS (opsi +12/+24 jam, masing-masing sekali per 24 jam). Jika timer habis, container berhenti; ketentuan HOKAS menyebut container yang berhenti 3 hari dapat dihapus otomatis. **Assistant tidak dapat mengakses panel HOKAS, jadi perpanjangan timer adalah tindakan pemilik.**

## Yang diselesaikan pada iterasi ini

1. **`/memory reset`**
   - Subcommand baru pada command `/memory` (jumlah command tetap 68).
   - `resetMemoryForUser(userId)` di `src/ai.js`: menghapus riwayat AI milik pemanggil di semua guild, **tidak** mengubah preferensi opt-out (`/memory disable` tetap nonaktif).
   - Handler `src/index.js` membalas jumlah entri yang dihapus dan status penyimpanan.
   - Unit test baru: daftar subcommand, penghapusan riwayat, preferensi pengguna lain tidak tersentuh, validasi user ID.
2. **Level reward yang dapat diuji**
   - Logika `syncLevelReward` dipindahkan dari `src/index.js` ke `src/level-rewards.js` sebagai `applyLevelReward`.
   - Perilaku: memilih reward tertinggi yang memenuhi level, melepas role reward lama yang aman di bawah role bot, menambahkan role target, mencatat audit, dan fail-safe (kembali `null` + log) bila izin/role tidak memadai.
   - Unit test baru mencakup pemilihan reward, penggantian role, audit, level belum memenuhi syarat, role tidak assignable, dan kegagalan izin.
3. **Dokumentasi diselaraskan**
   - `README.md`, `REQUIREMENTS_MATRIX.md`, dan `VPS_MIGRATION.md` kini menyatakan keputusan **tetap di HOKAS free** dan status VPS sebagai fallback opsional.
   - Starboard didokumentasikan memakai **5 reaksi ⭐** sesuai kode (`src/starboard.js`), bukan ❤️.

## Bukti pengujian

- `npm test` di salinan sementara terisolasi: **125/125 lulus** (production `data/` tidak disentuh), termasuk 3 test UI dashboard baru.
- `npm audit --omit=dev`: **0 vulnerabilities**.
- `node --check` pada file JS yang diubah: lulus.
- `git diff --check`: bersih.
- Catatan: `pg@8.23.1`/`pg-protocol@1.16.1` masih dalam rentang CVE-2026-142201 tanpa patch vendor; mitigasi penolakan NUL/`%00` pada `DATABASE_URL` sudah ada.

## Bukti live

**Baseline sebelum iterasi ini (`3c275e3`, 2026-12-18):**

- `/healthz`: HTTP 200, `{"ok":true,"service":"kunci-bot","botReady":true}`.
- `/api/status`: `applicationId=1545636382318272552`, `buildSha=3c275e3`, `botReady=true`, `commands=68` global / 0 guild (`commandRegistration.ok=true`), `intents.messageContent=true`, `model=openrouter/free`, `knowledgeBase=true`, `database.connected=true`, `jsonPersistence.connected=true` (`backend=postgresql`, 7 snapshot, 4 restored, 3 uploaded, 4 backed up), `oauthConfigured=true`, 1 guild, 1 ZEPETO feed guild.
- `npm run smoke:live`: exit 0.

**Setelah push iterasi ini (`17ec6a0`, 2026-12-18):**

- HOKAS auto-deploy berhasil ke build `17ec6a0`.
- `npm run smoke:live`: exit 0.
- `/healthz`: HTTP 200.
- `/api/status`: `applicationId=1545636382318272552`, `buildSha=17ec6a0`, `botReady=true`, `commands=68` global / 0 guild (`commandRegistration.ok=true`, synced `2026-12-18T05:32:06.799Z`), `intents.messageContent=true`, `model=openrouter/free`, `knowledgeBase=true`, `database.connected=true`, `jsonPersistence.connected=true` (`backend=postgresql`, 7 snapshot, 3 restored, 4 uploaded, 3 backed up), `oauthConfigured=true`, 1 guild, 1 ZEPETO feed guild, `aiUsage` 0 request pada proses baru.
- **Fresh live recheck (2026-12-18 ~05:53 UTC, build `49b4d45`):**
  - Dashboard OAuth session logged in as `+KUNCI+FREEMASON`; clicked “Uji koneksi AI” → **“Provider merespons · 1830 ms.”**
  - HOKAS panel logged in as `kunciofficial`: server `kunci-bot` **Running**, free plan, uptime timer **35:53:45**; both “Add 12 Hours” and “Add 24 Hours” already used for this window, next allowed after **18:43**.
- `/terms-of-service` dan `/privacy-policy`: HTTP 200 dengan title KUNCI BOT.
- `/auth/discord`: HTTP 302 ke Discord dengan `client_id=1545636382318272552` dan redirect URI callback HOKAS existing.
- Build `17ec6a0` memuat `/memory reset` dan `src/level-rewards.js`. Commit dokumentasi ini di-deploy otomatis oleh HOKAS; verifikasi pascadeploy dilakukan lewat `/api/status` dan `smoke:live`.

## Status per item: sudah terverifikasi vs belum / butuh pemilik

Tambahan yang **sudah terverifikasi live** pada 2026-12-18 ~05:53 UTC: login OAuth dashboard `+KUNCI+FREEMASON` + klik “Uji koneksi AI” → **“Provider merespons · 1830 ms.”** (sebelumnya 4106 ms pada 03:10 UTC); panel HOKAS (login `kunciofficial`) menunjukkan server Running (Free) dengan timer 35:53:45, tombol +12/+24 jam terpakai untuk jendela ini dan dapat dicoba lagi setelah 18:43.

Item berikut **belum** diklaim 100% terverifikasi live:

1. **Perpanjangan timer HOKAS free** — panel HOKAS menunjukkan timer berjalan (35:53:45 saat dicek) dan tombol +12/+24 jam sudah terpakai untuk jendela ini; pemilik perlu login lagi setelah tersedia (18:43) dan memperpanjang sebelum timer habis. Assistant tidak memiliki kendali atas panel HOKAS.
2. **Uji live multi-user/destruktif** yang sengaja tidak dijalankan ke data/member nyata:
   - pemicu starboard 5 akun berbeda dengan reaksi ⭐ (unit test lulus);
   - `/timeout`, `/kick`, `/ban` ke member asli (guard & unit test lulus; guard ke owner/self sudah terbukti live);
   - `/addemoji` dengan unggahan aset nyata (validasi & downloader lulus unit test);
   - event join/leave member baru (unit test lulus);
   - pengingat event H-10 menit live (unit test lulus);
   - auto-assign level reward saat naik level live (unit test lulus);
   - filter kategori emoji/sticker dengan aset nyata (server memiliki 0 emoji custom dan 5 sticker);
   - `/memory reset` live (unit test lulus; `/memory status|disable|enable` sudah terbukti live sebelumnya).
3. **Konten resmi MGL/AMK+69** — belum tersedia di knowledge base; bot mengarahkan ke staff. Diperlukan data resmi dari pemilik/komunitas.
4. **Ekivalensi payload PostgreSQL, restore produksi penuh, dan backup tingkat penyedia** — belum dibuktikan; backup bawaan HOKAS adalah fitur premium yang tidak aktif.
5. **Audit server Discord** — belum lengkap: state AutoMod yang persisten dan pengiriman alert, matriks role/channel overwrite, onboarding/akses newcomer, dan status verifikasi bot/application. Lihat [SERVER_AUDIT.md](SERVER_AUDIT.md). Role verifikasi saat ini sama dengan auto-role (`+KUNCI+ Member`) sesuai keputusan pemilik.
6. **Uptime jangka panjang** — bergantung pada perpanjangan timer free tier dan kondisi host HOKAS; pernah teramati latensi saat host hiccup.

## Checklist pemilik

- [x] ~~Buka dashboard KUNCI BOT, login dengan Discord, lalu jalankan tes provider AI.~~ Selesai 18 Des 2026 ~05:53 UTC: “Provider merespons · 1830 ms.”
- [ ] Perpanjang timer HOKAS setelah opsi +12/+24 jam tersedia lagi (18:43) dan sebelum timer habis (saat dicek sisa 35:53:45).
- [ ] (Opsional) Uji alur nyata: member baru join/verify, naik level dengan reward role, 5 akun memberi ⭐ pada satu pesan di channel starboard.
- [ ] (Opsional) Kirim data resmi MGL/AMK+69 agar knowledge base bisa dilengkapi.
- [ ] (Opsional) Putuskan apakah role verifikasi perlu dipisah dari auto-role dan apakah akan memakai VPS/upgrade HOKAS di masa depan.

## Pernyataan jujur

Semua pekerjaan yang dapat dilakukan dari sisi kode, pengujian otomatis, dokumentasi, commit/push, dan verifikasi HTTP live sudah diselesaikan, termasuk login OAuth dashboard dan uji provider AI pascadeploy (“Provider merespons · 1830 ms.”). Status **tidak** diklaim 100% terverifikasi live untuk item pada bagian di atas karena memerlukan perpanjangan timer panel HOKAS oleh pemilik, akun/aset Discord nyata, data resmi komunitas, atau verifikasi database/penyedia.
