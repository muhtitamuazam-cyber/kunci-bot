# KUNCI OFFICIAL Discord Server Audit

## Current completion status

The ZEPETO announcements and maintenance feed is configured for `#pengumuman`; a live smoke check on 2026-12-18 confirmed build `4e246c7`, bot ready in one guild, and `zepetoFeedGuilds: 1`. The same check confirmed 68 global commands, PostgreSQL connected, and JSON persistence connected. This proves current runtime health and a configured feed, but it does not prove delivery of a newly published article in this smoke check or that all Discord server settings are optimized. The full server audit is **not complete** because role permissions, channel overwrites, Community Onboarding, AutoMod, and Discovery eligibility still need direct inspection in Discord.

### Remaining server-side checklist

These steps require a server administrator in Discord. Record the resulting setting and test it with a non-staff account before treating each item as complete.

1. **Verification gate:** Decide whether new members should have access limited until verification. If yes, create a distinct verified role; do not use the current auto-role as proof of verification. Configure private/default channel visibility and bot role hierarchy, then test join, verify, and denied access paths.
2. **Role and channel permissions:** Review `@everyone`, `+KUNCI+ Member`, `+KUNCI+ Staff`, and the bot role against each private and public channel. Remove unintended Administrator/manage permissions and confirm the bot can only manage roles below its highest role.
3. **AutoMod:** In Server Settings → AutoMod, enable the available spam, mention-spam, and harmful-link rules appropriate to this community. Send alerts to a staff-only channel and test with harmless sample content.
4. **Onboarding:** In Server Settings → Onboarding, expose the rules, announcements, general chat, and team/LFG spaces. Offer game/team/region roles only if staff can maintain them; preview as a new member.
5. **Gaming layout:** Keep `#pengumuman` for official KUNCI notices and the ZEPETO feed. Use `#+KUNCI+ FM/WAR` or `#+KUNCI+ UMUM` for `/lfg create` and `/squad create`. Consider a tagged LFG forum with game, region, rank, mode, and player-count tags; add clips or ticket channels only if moderators will maintain them.
6. **Events and discovery:** Restrict event/tournament creation to trusted staff. Check Community requirements and Discovery eligibility in Server Settings; do not claim listing or public discoverability until Discord shows it enabled.
7. **Final verification:** Test the member journey, role assignment, permissions, AutoMod alert delivery, bot commands, and ZEPETO feed in the actual server. Record screenshots or observed outcomes without exposing tokens or OAuth callback URLs.

## Verified live state

- Dashboard identifies the server as `+KUNCI+ OFFICIAL` with 1,175 members. At the latest live check, the bot ran build `4e246c7`; 68 global slash commands were registered, PostgreSQL was connected, and the ZEPETO feed reported one configured guild.
- Bot-writable text channels include `#pengumuman`, `#peraturan`, `#selamat-datang`, `#mod-log`, `#starboard`, `#supporter-chat`, `#supporter-stage`, `#supporter-updates`, `#+KUNCI+ FM/WAR`, `#+KUNCI+ MEMBER`, `#+KUNCI+ STAF`, `#+KUNCI+ UMUM`, `#🔴RED TEAM`, `#🔵BLUE TEAM`, and `#afk-room`. Discord also showed `#exclusive-content` as a post-oriented forum surface.
- Existing server configuration sends welcome and goodbye notices to `#selamat-datang`, assigns `+KUNCI+ Member` automatically, uses that same role for `/verify`, and sends starboard posts to `#starboard`.
- The dashboard showed two upcoming events and one upcoming tournament, with no active LFG posts, squads, scrims, or giveaways at the time inspected. Engagement data covered 10 accounts; the emoji center showed 0 custom emoji and 5 stickers.
- The bot's safe role picker exposed `+KUNCI+ Member` and `+KUNCI+ Staff`. This is not a complete role audit: permission grants and all channel overwrites were not available in the inspected dashboard response.

## Changes already deployed

- Official Indonesian ZEPETO announcements and app updates are checked every 15 minutes and routed to `#pengumuman`. Startup verifies that the bot can write to that channel, records the current article IDs as a baseline, and skips old posts. New messages contain the official article link and suppress mentions. `/zepetofeed status`, `/preview`, `/set`, and `/disable` are available to staff. The public runtime status confirms one feed-configured guild.
- Database reconnects successfully after transient timeouts; the latest live smoke check reported bot ready and PostgreSQL connected.
- `/verify` now warns members when the verification role is also the automatic join role, instead of reporting a misleading successful verification. The server role and channel-overwrite configuration itself is unchanged.
- Local follow-up (not deployed): feed polling now logs missing or cross-guild channels with guild/channel IDs, and the dedicated feed tests pass 8/8. Live build `4e246c7` does not include this observability improvement yet.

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

## Audit boundary

The channel inventory above is the bot's writable text-channel list plus the visible `#exclusive-content` surface. The full role-permission matrix, every channel overwrite, Community/Onboarding settings, and Discord Discovery eligibility were not verified. Do not treat those items as audited or claim the server is fully configured until inspected in Discord server settings.
