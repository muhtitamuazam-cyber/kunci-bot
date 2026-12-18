# KUNCI OFFICIAL Discord Server Audit

## Verified live state

- Dashboard identifies the server as `+KUNCI+ OFFICIAL` with 1,175 members. The bot is live on build `20e1c2a`; 68 global slash commands are registered, PostgreSQL is connected, and the ZEPETO feed reports one configured guild.
- Bot-writable text channels include `#pengumuman`, `#peraturan`, `#selamat-datang`, `#mod-log`, `#starboard`, `#supporter-chat`, `#supporter-stage`, `#supporter-updates`, `#+KUNCI+ FM/WAR`, `#+KUNCI+ MEMBER`, `#+KUNCI+ STAF`, `#+KUNCI+ UMUM`, `#🔴RED TEAM`, `#🔵BLUE TEAM`, and `#afk-room`. Discord also showed `#exclusive-content` as a post-oriented forum surface.
- Existing server configuration sends welcome and goodbye notices to `#selamat-datang`, assigns `+KUNCI+ Member` automatically, uses that same role for `/verify`, and sends starboard posts to `#starboard`.
- The dashboard showed two upcoming events and one upcoming tournament, with no active LFG posts, squads, scrims, or giveaways at the time inspected. Engagement data covered 10 accounts; the emoji center showed 0 custom emoji and 5 stickers.
- The bot's safe role picker exposed `+KUNCI+ Member` and `+KUNCI+ Staff`. This is not a complete role audit: permission grants and all channel overwrites were not available in the inspected dashboard response.

## Changes already deployed

- Official Indonesian ZEPETO announcements and app updates are checked every 15 minutes and routed to `#pengumuman`. Startup verifies that the bot can write to that channel, records the current article IDs as a baseline, and skips old posts. New messages contain the official article link and suppress mentions. `/zepetofeed status`, `/preview`, `/set`, and `/disable` are available to staff. The public runtime status confirms one feed-configured guild.
- Database reconnects successfully after transient timeouts; the latest live smoke check reported bot ready and PostgreSQL connected.

## Esports and gaming setup recommendations

1. Use the existing team and voice channels for teams, then add game-specific self-roles (game, region, rank) and onboarding questions so members see only relevant spaces.
2. Add a tagged Forum for `LFG / Scrim` with tags such as game, region, rank, mode, and player count. Keep tournament registration, match schedules, and results easy to find; use Discord Scheduled Events for scrims and tournaments.
3. Add a clips/highlights channel and a support/ticket entry point if those are part of the server's actual activity. Keep `#pengumuman` for official KUNCI notices, including the ZEPETO feed, with no mass mentions from automation.
4. Review the verification flow before treating it as an access gate: auto-role and verification currently target the same `+KUNCI+ Member` role. A proper gate needs a distinct verified role and channel visibility rules. Check the staff role's permissions and hierarchy before permitting role assignment.
5. Enable Discord AutoMod spam and mention filters with alerts sent to a private staff channel. Keep scheduled-event creation limited to trusted event staff.

Discord's [Forum Channels](https://support.discord.com/hc/en-us/articles/6208479917079-Forum-Channels-FAQ) support organized posts and tags; [Scheduled Events](https://support.discord.com/hc/en-us/articles/4409494125719-Scheduled-Events) notify interested members; and [AutoMod](https://support.discord.com/hc/en-us/articles/4421269296535-AutoMod-FAQ) provides keyword and spam filters. [Community Onboarding](https://support.discord.com/hc/en-us/articles/11074987197975-Community-Onboarding-FAQ) can assign roles and surface channels based on member choices.

## Audit boundary

The channel inventory above is the bot's writable text-channel list plus the visible `#exclusive-content` surface. The full role-permission matrix, every channel overwrite, Community/Onboarding settings, and Discord Discovery eligibility were not verified. Do not treat those items as audited or claim the server is fully configured until inspected in Discord server settings.
