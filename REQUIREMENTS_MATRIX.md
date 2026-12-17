# KUNCI BOT — Master Task Evidence Matrix

Tanggal verifikasi: 2026-12-17

| Area master task | Implementasi dan bukti yang tersedia | Status |
|---|---|---|
| Existing bot preserved | Existing Discord Application ID `1545636382318272552`, HOKAS service, and GitHub repository retained | Terverifikasi |
| Slash commands and intents | 63 commands on live `/api/commands`; `/ping` manual test passed; Message Content remains opt-in | Sebagian terverifikasi; full command sweep belum dilakukan |
| Discord Discovery and verification | Existing app `1545636382318272552` shows “You're already in” and “Disable Discovery” in Developer Portal. Portal says profile can take up to 24 hours to appear. Public preview shows current summary/expanded description, Terms/Privacy URLs, support server, and 63 current commands are served by production `/api/commands` | Discovery opt-in verified. Public indexing is pending Discord propagation (up to 24 hours); preview still shows cached old `/ask` command text and stale Presence data-access display |
| AI and knowledge base | Live OpenRouter `openrouter/free`, `/ask` grounding, conversation memory/forget-me, bounded read-only knowledge tool; community approval for MGL and AMK+69 facts is missing | Implemented; partial manual acceptance |
| Member management | Welcome/goodbye, profiles/stats, role/self-role/auto-role/verification, and invites exist in source; invite and config paths have automated coverage | Implemented; Discord acceptance for welcome/role flows outstanding |
| Leveling and achievements | Guild-scoped XP, rank/leaderboard, missions, achievements, voice XP, anti-farming, configurable `/levelrole` rewards on XP level-up; unit tests cover guild isolation, XP economy, missions and reward config | Implemented; live Discord role-hierarchy acceptance incomplete |
| Emoji and sticker center | Commands provide category filters (Gaming, Funny, Reaction, Love, Sad, Victory, MGL, AMK+69) against actual existing emoji/sticker names; add-emoji checks Discord permissions | Implemented; asset naming conventions and live Discord acceptance incomplete |
| Social features | Birthday, polls, suggestions, starboard, reminders, quote, avatar/banner, meme and keyless GIF fallback exist | Implemented; full Discord acceptance incomplete; Tenor search provider not configured |
| Gaming ecosystem | LFG, squad lifecycle (create/list/join/leave), events/reminders, tournaments, random teams, giveaway and tickets exist with unit-level persistence coverage | Implemented; matchmaking/MGL-specific workflows and live acceptance incomplete |
| Security and moderation | Anti-spam/raid/phishing/mass-mention, warnings, timeout/kick/ban, audit logs, hierarchy and exemptions exist; automated policy tests pass | Implemented; live permission and destructive-action acceptance incomplete |
| Virtual economy | Guild-scoped balance/daily/work/shop/inventory/transfer/claim; virtual-only shop and conservation checks are tested | Implemented; full Discord acceptance incomplete |
| Staff and dashboard | OAuth2 Manage Guild/Admin check, signed sessions, protected analytics, module overview, guild-scoped read-only staff console for reports/moderation/events/squads/tournaments, and validated auto-role/verification/starboard config endpoints | Partially implemented; no full moderation action console or complete live acceptance |
| PostgreSQL feature persistence | Existing `DATABASE_URL` PostgreSQL stores feature snapshots. Live restart status confirmed 3 found, 3 restored, 0 uploaded, 3 local backups; automated simulation restores exact values | Restore path verified for three production stores; exact live payload comparison and other stores remain unverified |
| Hosting backup and recovery | Local JSON backups with retention and PostgreSQL snapshots exist. HOKAS built-in hosting backup is a premium feature and is not active | Partial; provider-level backup/recovery remains unverified |
| Engineering gates | Latest local run: 41/41 tests, `npm audit --omit=dev` 0 vulnerabilities, syntax checks and `git diff --check` pass; production smoke confirms health, OpenRouter and PostgreSQL | Automated and targeted live checks pass; not a full feature acceptance suite |
| Production runtime | Existing HOKAS service reports build `83d5cac`, bot ready, 63 commands, PostgreSQL connected, OpenRouter configured; `/healthz`, `/api/status`, `/api/commands`, `/terms-of-service`, and `/privacy-policy` returned HTTP 200 on 2026-12-17 | Live runtime verified. Tenor unavailable; Discord-side cached metadata may lag command registration |

## Acceptance boundary

Bot, OpenRouter configuration, PostgreSQL snapshot recovery and Discovery opt-in are operational on the existing application and hosting. The full master task is not complete: multiple Discord feature flows have not received live acceptance, community-approved MGL/AMK+69 knowledge is absent, the dashboard is partial, hosting-level backups are not enabled, and public directory propagation is pending. Do not report 99% or 100% until these requirements have corresponding evidence.
