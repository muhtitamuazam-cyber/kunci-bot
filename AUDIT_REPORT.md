# KUNCI BOT — Audit & Deployment Report

Tanggal audit: 2026-12-16

## 1. Kondisi awal

- Repository existing dipertahankan; tidak membuat Discord Application, bot, atau server baru.
- Application ID tetap `1545636382318272552`.
- Arsitektur: Node.js ES modules, Discord.js 14, JSON persistence, dashboard HTTP, optional PostgreSQL.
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

- Local verification: 37/37 tests pass, including mission progress/claim rules, staff access to private tickets, free OpenRouter routing, privacy-safe AI usage metrics, untrusted AI history handling, bounded read-only AI knowledge tool calls, and Discord gateway readiness health checks; `npm audit --omit=dev` reports zero vulnerabilities; `git diff --check` is clean.
- `git diff --check`: clean.
- Production `/healthz`: HTTP 200.
- Production `/api/status`: HTTP 200 on repeated checks; reports 61 commands, OpenRouter, OAuth, and knowledge base enabled.
- Production `/api/commands`: HTTP 200 with 61 commands.
- Production application ID matches the existing Discord application.

## 5. Known limitations

- PostgreSQL is configured but currently reports `connected: false` with a connection timeout; local JSON persistence remains active and prevents data loss during provider connectivity problems.
- Direct Discord UI acceptance (`/ping`, `/balance`, `/ask`) needs one manual run with the Discord window targetable.
- Credential exposure: a Render setup form displayed Discord/OpenRouter environment values in plain text during a read-only inspection. Values were not copied into source, logs, or this report; rotate those exposed credentials directly in their provider consoles before further use.
- A later read-only view of HOKAS GitHub settings rendered its deployment webhook secret in the page text. The value was not copied; rotate the HOKAS webhook secret and update the matching GitHub webhook before relying on push deployment.
- Render free deployment was not created because Render requested billing-card setup; HOKAS currently advertises a no-card free tier, and the existing HOKAS deployment remains the active host. Renewal was confirmed in the dashboard, with about 27 hours remaining at the latest check.
- Tenor is optional and not configured; GIF fallback uses a keyless Wikimedia path.

## 6. Deployment history

- Latest stable production source is the rollback-safe version that keeps PostgreSQL optional during startup.
- The database startup experiment was reverted after it caused hosting gateway failures; the optional database module remains in the repository for a future provider-compatible connection.

## 7. Local changes not yet deployed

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
- Added deterministic persistence, feature, policy, economy-invariant, dashboard authorization, and HTTP endpoint coverage. Local suite passes 37/37 and `npm audit --omit=dev` reports zero vulnerabilities.
- These changes are committed and pushed to review branch `codex/kunci-bot-upgrade-20261216`; they have not been deployed or tested against HOKAS MySQL. The existing HOKAS database is `hokas_s41efc_kunci_bot` at `127.0.0.1:3306` with the same username and remains empty. The service Manage form now has unsaved `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, and `MYSQL_DATABASE` entries staged. Set `MYSQL_PASSWORD` in the same form before saving; the password was not read or copied. Rotate the database password previously exposed during setup.
- Latest direct runtime check returned HTTP 200 for `/healthz` and `/api/status`; 61 commands, OpenRouter, OAuth, and knowledge base were active; PostgreSQL remained disconnected due to a timeout and Tenor was not configured. HOKAS GitHub settings showed the existing `main` service at commit `c705fc1`; repository `main` remains `57150fc`, and the upgrade branch remains unmerged and undeployed.

## 8. Manual next actions

1. Configure the existing HOKAS MySQL database with `MYSQL_HOST=127.0.0.1`, `MYSQL_PORT=3306`, and its `MYSQL_USER`/`MYSQL_DATABASE`; rotate its password and install the replacement as `MYSQL_PASSWORD`. Then verify snapshots connect and survive a restart.
2. Rotate the HOKAS deploy webhook secret and Discord/OpenRouter credentials exposed in the Render setup form; update existing provider/HOKAS values directly and verify the existing bot credential before deployment.
3. Deploy the reviewed local changes to the existing HOKAS service only after the runtime credential and database blockers are resolved; then run `/ping`, `/balance`, a grounded `/ask`, dashboard settings, and persistence checks.
