# KUNCI OFFICIAL Discord Server Audit

## Current completion status

Discord Follow for the verified `Zepetto PB Indonesia` announcement channels is now configured in KUNCI `#pengumuman`: one subscription for `#🚨maintenance🚨` and one for `#📣pengumuman`. The duplicate announcement subscriptions were removed with the owner's approval. Server Settings → Integrations → Channels Followed was rechecked and showed exactly those two sources posting to `#pengumuman`. The `Manage Webhooks` override is Allow only for `+KUNCI+ Staff` on that destination channel. The existing bot `/zepetofeed` continues to fetch the separate ZEPETO avatar-app help center; it is not the Point Blank feed. Exact-name Discovery search confirms the KUNCI listing appears; verification badge and broad search reach remain unconfirmed. The full server audit remains **incomplete**: role permissions, channel overwrites, AutoMod, Onboarding details, and end-to-end member access still need review.

### Remaining server-side checklist

These steps require a server administrator in Discord. Record the resulting setting and test it with a non-staff account before treating each item as complete.

1. **Verification gate:** Decide whether new members should have access limited until verification. If yes, create a distinct verified role; do not use the current auto-role as proof of verification. Configure private/default channel visibility and bot role hierarchy, then test join, verify, and denied access paths.
2. **Role and channel permissions:** Review `@everyone`, `+KUNCI+ Member`, `+KUNCI+ Staff`, and the bot role against each private and public channel. Remove unintended Administrator/manage permissions and confirm the bot can only manage roles below its highest role.
3. **Zepetto PB announcements — complete:** channel-level Manage Webhooks is Allow only for `+KUNCI+ Staff` on KUNCI `#pengumuman`. Exactly one native Follow subscription for each verified source, `#🚨maintenance🚨` and `#📣pengumuman`, is confirmed under Server Settings → Integrations → Channels Followed, both posting to `#pengumuman`. The separate `/zepetofeed` integration fetches ZEPETO avatar-app articles; keep its identity clear and do not describe it as Point Blank news.
4. **AutoMod:** Five preset rules were visibly switched on during the latest read-only inspection: profile-name words, mention spam, suspected spam content, commonly flagged words, and scam/phishing terms. Two rules route alerts to `#mod-log`. Discord's earlier Safety Setup summary showed 0/5, which conflicts with the visible rule switches; confirm the persisted state and alert delivery in Discord before calling this complete. No AutoMod settings were changed.
5. **Onboarding:** In Server Settings → Onboarding, expose the rules, announcements, general chat, and team/LFG spaces. Offer game/team/region roles only if staff can maintain them; preview as a new member.
6. **Gaming layout:** Keep `#pengumuman` for official KUNCI notices and followed Point Blank/Zepetto announcements. Use `#+KUNCI+ FM/WAR` or `#+KUNCI+ UMUM` for `/lfg create` and `/squad create`. Consider a tagged LFG forum with game, region, rank, mode, and player-count tags; add clips or ticket channels only if moderators will maintain them.
7. **Events and discovery:** Restrict event/tournament creation to trusted staff. Exact-name Discovery search currently returns KUNCI; this does not establish bot verification or broad search ranking.
8. **Final verification:** Test the member journey, role assignment, permissions, AutoMod alert delivery, bot commands, and both Zepetto announcement relays in the actual server. Record screenshots or observed outcomes without exposing tokens or OAuth callback URLs.

## Verified live state

- Dashboard identifies the server as `+KUNCI+ OFFICIAL` with 1,175 members. Latest live smoke check reports build `cac6a02`; 68 global slash commands were registered, PostgreSQL was connected, and the ZEPETO feed reported one configured guild.
- Bot-writable text channels include `#pengumuman`, `#peraturan`, `#selamat-datang`, `#mod-log`, `#starboard`, `#supporter-chat`, `#supporter-stage`, `#supporter-updates`, `#+KUNCI+ FM/WAR`, `#+KUNCI+ MEMBER`, `#+KUNCI+ STAF`, `#+KUNCI+ UMUM`, `#🔴RED TEAM`, `#🔵BLUE TEAM`, and `#afk-room`. Discord also showed `#exclusive-content` as a post-oriented forum surface.
- Existing server configuration sends welcome and goodbye notices to `#selamat-datang`, assigns `+KUNCI+ Member` automatically, uses that same role for `/verify`, and sends starboard posts to `#starboard`.
- The dashboard showed two upcoming events and one upcoming tournament, with no active LFG posts, squads, scrims, or giveaways at the time inspected. Engagement data covered 10 accounts; the emoji center showed 0 custom emoji and 5 stickers.
- The bot's safe role picker exposed `+KUNCI+ Member` and `+KUNCI+ Staff`. This is not a complete role audit: permission grants and all channel overwrites were not available in the inspected dashboard response.

## Changes already deployed

- Official Indonesian ZEPETO avatar-app announcements and app updates are checked every 15 minutes and routed to `#pengumuman`. This is implemented and live, but it does not satisfy the Point Blank/Zepetto Discord relay requested by the owner. Startup verifies that the bot can write to that channel, records current article IDs as a baseline, and skips old posts. `/zepetofeed status`, `/preview`, `/set`, and `/disable` are available to staff.
- Database reconnects successfully after transient timeouts; the latest live smoke check reported bot ready and PostgreSQL connected.
- `/verify` now warns members when the verification role is also the automatic join role, instead of reporting a misleading successful verification. The server role and channel-overwrite configuration itself is unchanged.
- Feed poller logging for unavailable/cross-guild channels is deployed. Build `be2e37c` assigns the member role before invite lookup; `3c62c12` hardens `/addemoji` downloads; `cac6a02` adds rules/sanctions and the MGL server tag from KUNCI `#peraturan` to AI knowledge. Live health and smoke checks pass, and local tests passed 120/120. This does not implement the Point Blank/Zepetto source relay (native Discord Follow handles that relay).

## Esports and gaming setup recommendations

1. Use the existing team and voice channels for teams, then add game-specific self-roles (game, region, rank) and onboarding questions so members see only relevant spaces.
2. Add a tagged Forum for `LFG / Scrim` with tags such as game, region, rank, mode, and player count. Keep tournament registration, match schedules, and results easy to find; use Discord Scheduled Events for scrims and tournaments.
3. Add a clips/highlights channel and a support/ticket entry point if those are part of the server's actual activity. Keep `#pengumuman` for official KUNCI notices, including the ZEPETO feed, with no mass mentions from automation.
4. Review the verification flow before treating it as an access gate: auto-role and verification currently target the same `+KUNCI+ Member` role. A proper gate needs a distinct verified role and channel visibility rules. Check the staff role's permissions and hierarchy before permitting role assignment.
5. Enable Discord AutoMod spam and mention filters with alerts sent to a private staff channel. Keep scheduled-event creation limited to trusted event staff.

## Gaming commands already available

- Members can use `/lfg create` and `/squad create`; these replies appear in the channel where the command is invoked. A dedicated gaming channel is recommended so these posts do not crowd `#pengumuman` or general chat.
- Staff with Manage Events can use `/event create`, `/tournament create`, and `/scrim create`. Members can browse and join the resulting events, tournaments, and scrims with the corresponding `list`, `register`, or `join` subcommands.
- Practical first rollout using existing channels: run LFG and squad commands in `#+KUNCI+ FM/WAR` or `#+KUNCI+ UMUM`; publish official notices only in `#pengumuman`; keep moderation discussion in `#mod-log`.

Discord's [Forum Channels](https://support.discord.com/hc/en-us/articles/6208479917079-Forum-Channels-FAQ) support organized posts and tags; [Scheduled Events](https://support.discord.com/hc/en-us/articles/4409494125719-Scheduled-Events) notify interested members; and [AutoMod](https://support.discord.com/hc/en-us/articles/4421269296535-AutoMod-FAQ) provides keyword and spam filters. [Community Onboarding](https://support.discord.com/hc/en-us/articles/11074987197975-Community-Onboarding-FAQ) can assign roles and surface channels based on member choices.

## Live delta — 2026-12-18

- HOKAS smoke check passed on build `cac6a02`: existing Application ID, bot ready, 68 global commands (0 guild), OpenRouter free model configured, knowledge base enabled, one ZEPETO feed guild, PostgreSQL connected, and JSON persistence connected with seven snapshots. Anonymous dashboard/AI-test requests correctly received 401; the authenticated dashboard session expired after restart, so no new provider test was run.
- Authenticated dashboard's fixed AI-provider test returned “Provider merespons · 4106 ms”; dashboard's recent audit list also contained live `voice_xp` awards; provider routing and voice XP have runtime evidence.
- Fresh recheck 2026-12-18 ~05:53 UTC (build `49b4d45`): dashboard session `+KUNCI+FREEMASON` clicked “Uji koneksi AI” → **“Provider merespons · 1830 ms.”** HOKAS panel logged in as `kunciofficial`: server Running (Free), uptime timer 35:53:45; both Add 12 Hours and Add 24 Hours already used for this window, next attempt after 18:43.
- Verified official Zepetto PB `#🚨maintenance🚨` and `#📣pengumuman` each appear exactly once under KUNCI Server Settings → Integrations → Channels Followed; both post into KUNCI `#pengumuman`.
- Removed two duplicate subscriptions from the official announcement channel after owner approval; left its single subscription and the maintenance subscription intact.
- KUNCI `#pengumuman` channel permission `Manage Webhooks` is Allow for `+KUNCI+ Staff`, scoped to that role and channel.
- Discord Access remains set to `Discoverable`, and exact-name search returns the public server listing. Profile metadata has the Gaming category, Esports + Events subcategories, and POINT BLANK + esports tags. Removed unrelated Entertainment and duplicate Gaming subcategories; reopening settings confirmed the selection persisted. The language menu did not offer Indonesian, so the current search language remains English. No Verified badge was visible and broad search ranking is not guaranteed.
- Direct Discovery search for the exact name `KUNCI OFFICIAL` returned the server listing (1,175 members; 20 online at the time checked). No Verified badge was visible on that result. This confirms it appears in an exact-name search, not Discord verification or broad search ranking.
- Onboarding is enabled. The new-member preview showed one required generic welcome question; its default channel preview reported 4 channels and 0 chattable. This needs an access and member-journey review before it can be called ready for newcomers. Do not alter access rules without an authorized admin plan.
- Follow-up permission inspection found the likely reason: server `@everyone` has `View Channels` enabled but `Send Messages and Create Posts` disabled globally; `+KUNCI+ Member` has sending enabled and is auto-assigned to new joins. The four onboarding defaults are the `INFORMATION` category's `#peraturan`, `#pengumuman`, `#selamat-datang`, and `#starboard`; Discord's preview counts zero chat channels before the auto-role applies. The Member role has 1,141 members. A dedicated `#umum` channel with a narrow send override for `@everyone`, then adding it to onboarding defaults, would let new arrivals chat immediately without opening the rest of the server. This permission expansion is pending the owner's action-time confirmation.
- Safety Setup read-only inspection: Raid Protection 3/3 and DM/Spam Protection 5/5 enabled. The latest AutoMod detail view showed all five preset switches enabled, including suspected-spam and flagged-word alerts to `#mod-log`; this conflicts with the prior 0/5 summary and needs a fresh persisted-state/alert-delivery check. No security settings were changed.
- Community Overview sends Safety Notifications to private `#mod-log`, but sends Community Updates to `#selamat-datang`; Discord recommends a role-restricted destination because updates can contain sensitive admin information. This needs an admin to choose a private destination.
- Role inspection: `+KUNCI+ MASTER` has Administrator enabled and 6 members. KUNCI BOT's managed role has Administrator disabled, but has Manage Server, Manage Channels/Roles, Kick/Ban/Timeout, and Manage Messages. `+KUNCI+ Member` has no server management/moderation permissions and has 1,141 members. Full role/channel overwrite matrix and effective access were not audited.
- Remaining server audit is open: effective role/channel access matrix, reconcile the AutoMod overview with its enabled rule switches and test alert routing, Onboarding preview/member journey, bot/application verification status, and runtime member-gate tests.

## Audit boundary

The channel inventory above is the bot's writable text-channel list plus the visible `#exclusive-content` surface. The full role-permission matrix, every channel overwrite, Community/Onboarding settings, and Discord Discovery eligibility were not verified. Do not treat those items as audited or claim the server is fully configured until inspected in Discord server settings.
