# KUNCI BOT — Audit & Deployment Report

Tanggal audit: 2026-12-17

## 1. Kondisi awal

- Repository existing dipertahankan; tidak membuat Discord Application, bot, atau server baru.
- Application ID tetap `1545636382318272552`.
- Arsitektur: Node.js ES modules, Discord.js 14, JSON feature stores, dashboard HTTP, PostgreSQL primary database and feature snapshots (legacy optional MySQL snapshot path retained).
- Hosting existing HOKAS dipertahankan.

## 2. Fitur yang tersedia

- 61 slash commands dengan registration idempotent dan permission checks.
- AI: `/ask`, `/chat`, `/translate`, `/summarize`, `/explain`, knowledge retrieval, memory opt-out.
- Member: welcome/goodbye, auto-role, verification, self-role, invite tracking, profile/statistics.
- Leveling: XP chat/voice/command, rank, leaderboard, missions, achievements, anti-farming cooldown.
- Media/social: emoji/sticker, meme, keyless GIF fallback, avatar/banner, birthday, poll, suggestion, starboard, reminder, quote.
- Gaming: LFG, events, tournaments, random teams, giveaway.
- Moderation/security: anti-spam, anti-phishing, anti-mass-mention, anti-raid alert, warn/timeout/kick/ban, audit log, role hierarchy.
- Economy: balance, daily, work, shop, inventory, transfer, claim, missions, XP/coin leaderboards with valid member IDs.
- Staff: reports, tickets, moderation logs, protected commands.
- Dashboard: health, status, command inventory, OAuth2 login, guild permission checks, protected metrics, module overview. Local work adds validated auto-role, verification-role, and starboard settings endpoints.

## 3. Engineering and security

- Secrets remain in hosting environment; none are committed to source.
- Slash commands are preferred; privileged Message Content intent is opt-in only.
- Input validation, rate/cooldown controls, permission checks, hierarchy checks, structured error paths, migrations, and JSON backups are present.
- `npm audit --omit=dev`: 0 vulnerabilities.

## 4. Verification evidence

- Current source verification: 38/38 tests pass, including PostgreSQL snapshot startup, write, and simulated restart restore; `npm audit --omit=dev` reports zero vulnerabilities; syntax checks and `git diff --check` are clean.
- `git diff --check`: clean.
- Production host `kunci-bot-762ce3.subhub.tr` `/healthz`: HTTP 200 with `botReady: true`.
- Production `/api/status`: HTTP 200; one guild, PostgreSQL `connected: true`, and OpenRouter/OAuth/knowledge base configured.
- Production `/api/commands`: HTTP 200 with 61 commands.
- Production application ID matches the existing Discord application.
- HOKAS console confirms the existing bot logged in as `KUNCI BOT#9821`, registered 61 guild slash commands, and reports `Database: connected`.
- HOKAS GitHub deployment confirms branch `codex/kunci-bot-upgrade-20261216`, commit `f10b2b7`, status `Deployed`; dependency installation completed.

## 5. Known limitations

- PostgreSQL JSON snapshots are active in production (`jsonPersistence.backend: postgresql`, `connected: true`). A normal HOKAS restart returned healthy with the same build SHA, bot ready, database connected, and snapshot persistence connected. A read-only Supabase query found three feature rows (`ai-memory.json`, `economy.json`, `moderation.json`) with latest snapshot at 2026-12-16 17:45 UTC. Exact payload equality after production restart has not been read back because it contains live member data.
- HOKAS free server has about 26 hours remaining on its current timer and shows a quick verification step to extend it; keep the existing host account active.
- Full Discord acceptance coverage for welcome/roles, leveling, achievements, emoji, moderation, and dashboard settings remains outstanding. A normal production process restart succeeded; exact live member-data equality has not been read back. Prior `/ping`, `/balance`, and grounded `/ask` manual checks are recorded in `AUDIT.md`.
- Provider consoles may display credentials to an authenticated account; no credential values belong in source or reports. Rotation status should be verified in the corresponding provider without copying secrets into chat.
- Render free deployment was not created because Render requested billing-card setup; the existing HOKAS service remains the active host.
- Tenor is optional and not configured; GIF fallback uses a keyless Wikimedia path.

## 6. Deployment history

- Latest production source is upgrade branch commit `f10b2b7`; HOKAS console confirms deploy and restart.

## 7. Changes included in deployed upgrade

- Added optional MySQL JSON snapshots for eight feature stores, preserving local JSON and backing up a local file before restoring a newer database snapshot. Discrete host/port/user/password/database env values are supported for HOKAS built-in MySQL.
- Giveaway records now persist and resume after restart; birthday input rejects impossible month/day values and announcements run once per year in the configured timezone.
- Event scheduling now requires an explicit timezone and resumes one 10-minute reminder after restart.
- Dashboard metrics and data endpoints now require a valid session even when OAuth is not configured; OAuth activation requires an HTTPS callback and a configured guild permission target.
- Dashboard process no longer runs bot JSON migrations/backups, preventing concurrent writes when hosted separately.
- Authenticated dashboard configuration endpoints can read/update auto-role, verification role, and starboard channel, with same-origin JSON checks and validation against the connected bot's guild, role hierarchy, and channel permissions.
- Invite tracking now persists by guild and inviter rather than living only in process memory.
- Invite snapshots are serialized per guild and their usage deltas account for multiple joins between updates.
- `/leaderboard` now supports XP and KUNCI Coin ranking and emits valid user mentions instead of the internal composite storage key.
- Daily and weekly missions now track real XP-granting activity, use ISO week boundaries, and reject claims until the activity target is met.
- Ticket channels now grant access to server roles with Manage Channels so staff can respond; ordinary roles remain excluded.
- Automatic moderation now exempts users with Administrator, Manage Messages, or Manage Guild.
- Staff can resolve open member reports with `/reports resolve`; the actor and timestamp are persisted and an audit event is recorded.
- Render manifest and dashboard default now select `openrouter/free` rather than `openrouter/auto`, to honor the free-provider preference. OpenRouter free routing still has provider availability and quota limits.
- `/healthz` now reports unhealthy until the Discord gateway is ready, and `/api/status` reports bot readiness and guild count.
- AI status now reports aggregate request outcomes and token counts without exposing prompts, API keys, or raw upstream error messages.
- AI conversation history is filtered to user/assistant text and explicitly treated as untrusted context rather than policy or community facts.
- AI may make one validated, read-only `search_community_knowledge` tool call per answer; it cannot invoke server administration tools.
- Added deterministic persistence, feature, policy, economy-invariant, dashboard authorization, and HTTP endpoint coverage. Local suite passes 38/38 and `npm audit --omit=dev` reports zero vulnerabilities.
- Upgrade branch commit `f10b2b7` is deployed on the existing HOKAS service. PostgreSQL stores feature snapshots in the existing connected project. Three feature files have snapshots so far; other files are inserted on first write.
- Tenor is not configured; the keyless Wikimedia GIF fallback remains active.

## 8. Manual next actions

1. Keep the existing HOKAS service alive by completing its quick verification before the current timer expires.
2. Finish the remaining Discord feature acceptance checks: welcome/roles, leveling/achievements, emoji, moderation, dashboard configuration, and verify selected production feature values after restart without exposing member data.
3. Review credential rotation and webhook settings in their provider consoles, keeping secrets out of chat, logs, and source control.

## 9. Persistence implementation and verification

- Added PostgreSQL JSON snapshot persistence for the eight feature JSON stores using the existing `DATABASE_URL` connection. Startup compares file timestamps with database snapshots, backs up local files before restores, uploads local-only or newer files, and retains unrecognized database snapshot rows as recovery files.
- Writes are serialized per feature file; a failed PostgreSQL snapshot connection retries. Graceful shutdown flushes snapshots before closing the PostgreSQL pool.
- The deployed revision has been restarted normally and returned ready with PostgreSQL persistence connected. Automated simulated restart restores all three seeded feature files with exact JSON values.
- This change adds startup counters (`snapshots`, `restored`, `uploaded`, `backedUp`, `unrecognized`) to `/api/status` and startup logs, enabling direct confirmation of the next production recovery run. The current source is tested; live counters are pending this revision's deployment. Manual Discord feature acceptance remains outstanding.
