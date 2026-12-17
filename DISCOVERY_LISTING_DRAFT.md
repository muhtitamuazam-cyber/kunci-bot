# KUNCI BOT — Discord Discovery copy (draft)

Application: existing KUNCI BOT (`1545636382318272552`). Do not publish until the operator reviews the terms and privacy draft below and confirms the public Discovery opt-in.

## Summary (English, under 200 characters)

AI help, moderation, leveling, games, virtual economy and community tools for the +KUNCI+ OFFICIAL Discord server.

## Expanded description (English)

KUNCI BOT is a community assistant for +KUNCI+ OFFICIAL, with slash commands for members and moderators.

**AI:** `/ask`, `/chat`, `/translate`, `/summarize`, `/explain`, `/forgetme`. Community answers use the server knowledge base; saved AI conversation memory can be erased with `/forgetme`. AI availability and limits depend on the configured provider.

**Members and progression:** `/profile`, `/userinfo`, `/memberstats`, `/invites`, `/rank`, `/leaderboard`, `/mission`, `/achievements`, `/levelrole`, `/verify`, `/selfrole`.

**Community and media:** `/poll`, `/suggest`, `/quote`, `/birthday`, `/remind`, `/avatar`, `/banner`, `/emoji`, `/emojilist`, `/randomemoji`, `/sticker`, `/randomsticker`, `/addemoji`.

**Games and events:** `/lfg`, `/squad`, `/event`, `/tournament`, `/randomteam`, `/giveaway`.

**Virtual economy:** `/balance`, `/daily`, `/work`, `/shop`, `/buy`, `/inventory`, `/transfer`, `/claim`. KUNCI Coin is virtual and has no cash value.

**Moderation and support:** `/report`, `/reports`, `/ticket`, `/warn`, `/warnings`, `/timeout`, `/kick`, `/ban`, `/auditlog`. Staff commands require Discord permissions and role hierarchy checks. `/help` lists the available commands. Some features require bot permissions and configuration in the server.

## General Information profile description (under 400 characters)

AI and community tools for +KUNCI+ OFFICIAL: knowledge-based `/ask`, `/chat`, leveling and missions, role tools, emoji/sticker center, games, events, virtual KUNCI Coin, tickets and permission-checked moderation. Use `/help` to explore commands. AI provider limits and Discord server permissions apply.

## Existing profile fields observed

- Support server: `+KUNCI+ OFFICIAL` (Discord labels it a Community Server).
- Website link: `https://kunci.framer.ai`.
- Current Terms and Privacy URLs are `zonaai.space` business SaaS policies. They describe PT AZZAM DIGITAL NETWORK's commercial ZONA AI platform rather than KUNCI BOT, so do not rely on them for the bot's Discovery listing.
- The portal's Discovery Status says: “You're ready to go! Click below to become discoverable.” Its check-list includes verification, slash commands, 2FA, support server, tags, locale, install URL, and policy links.

## Terms of Service (draft; requires owner review)

KUNCI BOT is provided for use in Discord communities, including +KUNCI+ OFFICIAL. By using it, you agree to follow Discord's Terms, Community Guidelines, and applicable policies. Do not use the bot to harass others, evade moderation, break laws, or abuse its services.

The bot provides community, AI, moderation, gaming, event, and virtual-economy features. AI responses may be incomplete or incorrect and are not official staff decisions. Moderation tools are available only to members with the required Discord permissions; server staff remain responsible for their actions. Virtual KUNCI Coin has no cash value and cannot be redeemed for money.

Features may be unavailable due to Discord, hosting, database, or AI-provider outages, quotas, or policy changes. The maintainers may update or disable features to protect the community. For help or questions, contact staff through the +KUNCI+ OFFICIAL support server.

## Privacy Policy (draft; requires owner review)

KUNCI BOT processes Discord user and server IDs to provide server features. Depending on commands and events used, its data stores may contain XP, levels, virtual coin balances and cooldowns, achievement/mission progress, invite counts, birthday month/day, reminders, user-submitted reports, moderation warnings and audit events, event/squad/tournament registrations, and short AI conversation history. Moderation records can include staff-entered reasons. Message text is not read for automatic message moderation unless the privileged Message Content intent is enabled in both Discord and the bot environment; current deployment keeps that intent opt-in.

AI requests made with `/ask`, `/chat`, `/translate`, `/summarize`, or `/explain` are sent to the configured AI provider (currently OpenRouter) to produce a response. Do not submit secrets or sensitive personal information. The provider processes requests under its own terms and privacy practices.

Feature data is stored in the bot's JSON data files and synchronized to the configured PostgreSQL database. The hosting provider operates the bot service. Local rolling backups retain up to ten snapshots per data file; a deleted item may therefore remain in a backup until that snapshot expires. Reminder entries are removed after delivery. AI conversation history is limited to recent turns and `/forgetme` deletes the active saved history for the caller; it does not erase moderation or financial-style virtual-economy records.

The data is used to operate the requested community features, prevent abuse, maintain auditability, and recover from service failures. The bot does not sell user data. Access to server-level reports and moderation records is restricted to authorized server staff. For a data question or deletion request, contact staff in +KUNCI+ OFFICIAL and identify the relevant feature; some records may be retained for abuse prevention, audits, or backups.

## Publication checklist

- Have the community/application owner review and approve the Terms and Privacy text and confirm the named support contact.
- Publish the approved policies on a stable public HTTPS URL and replace the unrelated ZONA AI links in the application settings.
- Update the General Information description and tags, add Indonesian as a supported locale if the portal offers it, and save the summary/expanded description above.
- Review the public profile preview. Only then opt into Discovery; enabling it agrees to Discord's Discovery Policy and lists the application on Discord discovery surfaces.
- Discord says a completed checklist and enabling Discovery do not guarantee directory inclusion; Discord may exclude apps that do not meet its policies.
