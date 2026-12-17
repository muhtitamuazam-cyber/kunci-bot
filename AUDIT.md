# KUNCI BOT — Existing Project Audit

Tanggal audit: 2026-12-17
Application ID: `1545636382318272552`

## Kesimpulan

Tidak ditemukan repository/source code KUNCI BOT lama, database, konfigurasi hosting, atau kredensial provider AI di komputer yang diaudit. Karena itu, project ini adalah fondasi pemulihan yang memakai Application Discord yang sudah ada; identitas dan Application ID tidak diganti.

## Existing architecture

- Runtime: Node.js.
- Discord library: `discord.js` v14.
- Entry point: `src/index.js`.
- Command registration: `src/register-commands.js`.
- Command definitions: `src/commands.js`.
- Database: primary PostgreSQL via `DATABASE_URL` is connected in the live runtime; feature stores snapshot to PostgreSQL table `kunci_json_snapshots` and keep local JSON as a working copy.
- Hosting/deployment: HOKAS server `kunci-bot`, startup `node src/index.js`, deployment berbasis GitHub.
- Secrets: tidak ditulis ke source; runtime saat ini memakai token yang disalin ke environment process.

## Verified current state

- Bot berhasil login sebagai KUNCI BOT#9821.
- Discord REST mengembalikan 63 global slash commands pada HOKAS melalui `/api/commands`.
- Manual acceptance test di server existing berhasil: `/ping` dikirim di `#peraturan` dan respons `Pong` dari KUNCI BOT terlihat di Discord.
- Manual economy acceptance test juga berhasil: `/balance` di `#peraturan` mengembalikan `0 KUNCI Coin` untuk akun penguji tanpa error.
- Manual AI acceptance test berhasil setelah grounding diperbaiki: `/ask` dengan pertanyaan `Apa nama komunitas?` mengembalikan jawaban knowledge-base `Nama komunitas ini adalah +KUNCI+ OFFICIAL`.
- Application ID tetap `1545636382318272552`.
- Portal sebelumnya menunjukkan slash-command installation dan privileged intents yang sudah tersedia. Source sekarang tidak mengaktifkan Message Content Intent secara default; `ENABLE_MESSAGE_CONTENT_INTENT=true` diperlukan secara eksplisit setelah approval portal.
- Dependency install, syntax check, dan 41 automated tests berhasil; `npm audit --omit=dev` melaporkan 0 vulnerability. GitHub Actions CI menjalankan test, audit dependency, dan `git diff --check` pada push/PR.
- Endpoint publik runtime terakhir: `/healthz` HTTP 200, `/api/status` HTTP 200, OpenRouter `configured: true`, OAuth `true`, knowledge base `true`; provider Tenor belum dikonfigurasi.
- Latest production deployment verified by smoke: branch `codex/kunci-bot-upgrade-20261216`, commit `b04dbf3`; bot ready, 63 slash commands, PostgreSQL and OpenRouter connected. Latest startup counters: 3 snapshots, 2 restored, 1 uploaded, 2 backed up, 0 unrecognized.
- Discord Developer Portal for the existing application exposes Discovery Status and says “You're ready to go! Click below to become discoverable.” Discovery has not been enabled. The existing Terms/Privacy URLs belong to ZONA AI's commercial SaaS rather than KUNCI BOT; a bot-specific listing and policy draft is in `DISCOVERY_LISTING_DRAFT.md` and is not published.

## Missing features

Belum terverifikasi: seluruh acceptance test manual untuk welcome/roles, leveling/achievements, emoji, moderation, dashboard settings, and exact feature values after a production restart. PostgreSQL snapshot startup/restore is covered by automated restart simulation and production reports connected; live member data was not read back. Tenor is optional and not configured. `/gif` has a keyless Wikimedia Commons fallback. MGL/AMK+69-specific knowledge and tournament/matchmaking workflows remain incomplete.

## Security and operational issues

- Discord token tersedia di environment hosting dan tidak disimpan di repository; secret manager terpisah tidak terverifikasi.
- Token tidak boleh dimasukkan ke source control, chat, log, atau laporan.
- Hosting free memiliki expiry/resource limit; backup HOKAS premium belum aktif.
- Dashboard OAuth2 memakai state/session cookie bertanda tangan, cookie `HttpOnly`/`Secure`/`SameSite`, permission check terhadap guild target, rate limit per client, serta endpoint dashboard terproteksi. Staff console read-only menampilkan laporan, audit events, event, squads, tournaments. Timeout/kick/ban actions use role hierarchy checks and audit log. HOKAS free-tier expiry/resource limits and provider-level backup remain operational risks.

## Implementation plan

1. Pertahankan credential hanya pada environment hosting; verifikasi kebijakan penyimpanan/rotasinya di provider.
2. Tambahkan database persisten dan migration sebelum fitur ekonomi, XP, memory, atau logging.
3. Implementasikan command core secara modular dengan permission checks, rate limits, dan tests.
4. Tambahkan provider AI dan knowledge base yang sumbernya disetujui komunitas; tanpa itu AI harus tetap disabled.
5. Bangun moderation, member management, leveling, economy, event, dan staff tools bertahap.
6. Buat dashboard hanya setelah API, authorization, audit log, dan deployment target tersedia.
7. Jalankan integration/security tests dan staging verification sebelum deployment.

## Current phase

Fondasi Discord dan modul komunitas berjalan di HOKAS. Implementasi saat ini mencakup 63 slash commands, OpenRouter free routing, knowledge base lokal, economy, daily/weekly missions, leveling per guild + anti-XP farming + voice XP + configurable reward roles, emoji/sticker category filters, welcome/goodbye, profile/member stats, role/self-role/auto-role/verification tools, invite tracking, anti-spam burst, anti-raid join burst, anti-phishing, anti-mass-mention, audit log, polling/suggestion, birthdays, reports, starboard, LFG/squad lifecycle/events/random teams, tournament registration, giveaway non-cash, private tickets dengan ownership check, persistent reminders, OAuth2 dashboard, read-only staff overview, PostgreSQL feature snapshots, schema migration/backup, keyless GIF fallback tervalidasi, dan 41 automated tests.

Dashboard terintegrasi sekarang menyediakan katalog status untuk 10 area master task (AI, member, leveling, emoji, moderation, economy, events, staff, analytics, dan konfigurasi) melalui halaman `/` dan endpoint privat `/api/dashboard`; `/api/status` juga menampilkan status provider tanpa membocorkan secrets; data metrics tetap dibaca dari persistence layer bot yang sama. Startup membuat snapshot backup JSON dengan retensi terbatas. Smoke test live tersedia melalui `npm run smoke:live`.

Master task keseluruhan belum selesai: komunitas perlu menyetujui/menambah fakta MGL dan AMK+69; full manual feature acceptance suite; verifikasi nilai spesifik data produksi setelah restart; dan backup/recovery level hosting. Owner approval for KUNCI-specific policies and Discovery opt-in has been provided; portal confirms “You're already in” and notes public propagation can take up to 24 hours. Build `d2ca7f0` is live; health and policy pages returned HTTP 200, production reports 63 commands, bot ready, and PostgreSQL snapshot writer connected. A real `/ask` invocation in the existing `#selamat-datang` channel returned “siap”; the production usage counter showed one successful provider request before restart. Slash-command registration refreshes both global and configured development-guild scopes. Discord autocomplete still shows an older `/ask` description after deployment/sync, and its application/scope is unidentified. Discovery preview showed Presence data-access metadata; Developer Portal still reported Presence Intent enabled on last read, though runtime does not request it. Staff dashboard now has a same-origin, session- and guild-checked report-resolution endpoint that records moderation audit events; live unauthenticated access returns 401. Authenticated staff resolution remains unverified end-to-end.
