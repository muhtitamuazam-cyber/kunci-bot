import 'dotenv/config';
import { Client, Events, GatewayIntentBits, REST } from 'discord.js';
import { commands } from './commands.js';
import { registerSlashCommands, shouldClearGuildCommands } from './command-registration.js';
import { hasCommandPermission, requiredInteractionPermission } from './command-permissions.js';
import { achievements, account, buy, claim, claimMission, gainXp, inventory, leaderboard, mission, shop, transfer, useItem } from './economy.js';
import { askOpenRouter, forgetMemoryForUser, isMemoryEnabled, setMemoryEnabled } from './ai.js';
import { addWarning, auditLog, getWarnings, writeAudit } from './moderation.js';
import { activeGiveaways, cancelGiveaway, chooseGiveawayWinner, closeLfg, closeScrim, createEvent, createGiveaway, createLfg, createScrim, createSquad, createTournament, finishGiveaway, joinLfg, joinSquad, leaveLfg, leaveSquad, listEvents, listLfg, listScrims, listSquads, listTournaments, markEventReminderSent, pendingEventReminders, prepareGiveawayEnd, randomTeams, registerScrim, registerTournament } from './gaming.js';
import { birthdayDateParts, birthdays, createReport, hasBirthdayAnnouncement, hasStarboardPost, isValidBirthday, markBirthdayAnnounced, markStarboardPosted, reports, resolveReport, setBirthday } from './social.js';
import { clearAutoRole, clearLevelReward, clearStarboardChannel, clearVerificationRole, clearZepetoFeed, getAutoRole, getGoodbyeChannel, getLevelRewards, getStarboardChannel, getVerificationRole, getWelcomeChannel, getZepetoFeed, setAutoRole, setLevelReward, setStarboardChannel, setVerificationRole, setZepetoFeed, updateZepetoFeedSeen } from './config.js';
import { addReminder, hasReminder, pendingReminders, removeReminder } from './reminders.js';
import { incrementInviteCount, inviteCount, inviteUseDeltas } from './members.js';
import { classifyAutomod, isAutomodExempt } from './moderation-policy.js';
import { runMigrations } from './migrations.js';
import { findCommonsGif, findGifSnapGif } from './media.js';
import { closeDatabase, initDatabase, markDatabaseError } from './database.js';
import { closeJsonPersistence, flushJsonPersistence, initJsonPersistence, initPostgresJsonPersistence } from './json-persistence.js';
import { setDashboardClient } from './dashboard.js';
import { closeTicketChannel, createTicketChannel, findOpenTicket, ticketChannelName, ticketPermissionOverwrites } from './tickets.js';
import { filterEmojiCategory } from './emoji-center.js';
import { downloadEmojiAsset, isValidEmojiName } from './emoji-asset.js';
import { channelWritableByBot, hasEffectiveVerificationRole, roleAssignableByBot } from './discord-config-validation.js';
import { createActivityXpGate } from './activity-xp.js';
import { createVoiceActivityTracker } from './voice-activity.js';
import { buildHelpMessage } from './help.js';
import { createSelfRolePanelRow, isSelfRole, parseSelfRoleButton, toggleSelfRole } from './self-role-panel.js';
import { setCommandRegistrationState } from './command-registration-state.js';
import { createStarboardReactionHandler } from './starboard.js';
import { processMemberJoin, processMemberLeave } from './member-join.js';
import { deliverEventReminder } from './event-reminders.js';
import { setupGiveaway } from './giveaway-setup.js';
import { deliverGiveawayEnd } from './giveaway-delivery.js';
import { createCooldownGate, createWindowCounter } from './moderation-state.js';
import { auditNotice, tryWriteAudit } from './audit-safety.js';
import { createZepetoFeedPoller, fetchZepetoArticles } from './zepeto-feed.js';

runMigrations();
const jsonPersistence = await initJsonPersistence();
console.log(`JSON snapshot persistence: ${jsonPersistence.connected ? `${jsonPersistence.backend} connected` : jsonPersistence.configured ? 'waiting for database' : 'not configured'}`);

const token = process.env.DISCORD_TOKEN;
if (!token) throw new Error('DISCORD_TOKEN is required.');
console.log(`KUNCI AI configuration: ${process.env.OPENROUTER_API_KEY ? 'configured' : 'missing'}`);

const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildInvites, GatewayIntentBits.GuildMessageReactions];
// Message content is privileged. Enable it only after approval in the Discord
// Developer Portal; moderation still handles mentions without this intent.
if (process.env.ENABLE_MESSAGE_CONTENT_INTENT === 'true') intents.push(GatewayIntentBits.MessageContent);
const client = new Client({ intents });
client.on(Events.Error, error => console.error('discord_client_error', error?.message ?? error));
client.on(Events.ShardError, error => console.error('discord_shard_error', error?.message ?? error));
setDashboardClient(client);
const spamWindows = createWindowCounter({ windowMs: 10_000, maxKeys: 20_000 });
const moderationCooldown = createCooldownGate({ cooldownMs: 60_000, maxKeys: 20_000 });
const canRewardActivityXp = createActivityXpGate({ cooldownMs: 60_000 });
const trackVoiceActivity = createVoiceActivityTracker({ minimumSessionMs: 10 * 60_000, rewardCooldownMs: 60 * 60_000 });
const inviteCache = new Map();
const KUNCI_GUILD_ID = '1507017917324333137';
const KUNCI_ANNOUNCEMENTS_CHANNEL_ID = '1508210284488294511';
const pollZepetoFeed = createZepetoFeedPoller(client, { getFeeds: getZepetoFeed, updateSeen: updateZepetoFeedSeen });
let zepetoFeedTimer;
const inviteFetchQueues = new Map();
const joinWindows = createWindowCounter({ windowMs: 30_000, maxKeys: 20_000 });
let persistenceReady = Promise.resolve();
function writeAuditSafely(...args) { return tryWriteAudit(writeAudit, args, error => console.error('audit_write_error', error?.message ?? 'unknown')); }
const suspiciousUrl = /(?:free[-_ ]?nitro|discordgift|steamcommunnity|dlscord|discorcl|airdrop|claim[-_ ]?crypto|bit\.ly\/|tinyurl\.com\/)/i;
const closingTicketIds = new Set();
const creatingTicketOwners = new Set();
const reminderTimers = new Map();
function canActOnMember(interaction, target) {
  if (!interaction.guild || !target) return false;
  if (target.id === interaction.guild.ownerId) return interaction.user.id === interaction.guild.ownerId;
  if (interaction.user.id === interaction.guild.ownerId || interaction.member?.permissions?.has('Administrator')) return true;
  return interaction.member?.roles?.highest?.position > target.roles.highest.position;
}
function canManageRole(interaction, role) {
  if (!interaction.guild || role?.managed) return false;
  if (interaction.user.id === interaction.guild.ownerId || interaction.member?.permissions?.has('Administrator')) return role.position < interaction.guild.members.me.roles.highest.position;
  return role.position < interaction.member.roles.highest.position && role.position < interaction.guild.members.me.roles.highest.position;
}
async function syncLevelReward(member, level) {
  if (!member?.guild || !Number.isInteger(level)) return null;
  const configured = getLevelRewards(member.guild.id);
  const eligible = configured.filter(row => row.level <= level);
  const targetRow = eligible.at(-1);
  if (!targetRow) return null;
  const botMember = member.guild.members.me;
  const target = member.guild.roles.cache.get(targetRow.roleId);
  if (!roleAssignableByBot(member.guild, target)) return null;
  const previousRewardIds = new Set(eligible.filter(row => row.roleId !== target.id).map(row => row.roleId));
  const previousRoles = member.roles.cache.filter(role => previousRewardIds.has(role.id) && role.position < botMember.roles.highest.position);
  try {
    if (previousRoles.size) await member.roles.remove(previousRoles, 'Replacing lower level reward role');
    if (!member.roles.cache.has(target.id)) await member.roles.add(target, `Reached level ${level}`);
    if (!member.roles.cache.has(target.id)) return null;
    writeAuditSafely(member.guild.id, 'level_reward', client.user.id, member.id, `level:${targetRow.level} role:${target.id}`);
    return target;
  } catch (error) {
    console.error('level_reward_error', error.message);
    return null;
  }
}

client.once(Events.ClientReady, async readyClient => {
  console.log(`KUNCI BOT ready as ${readyClient.user.tag}`);
  if (!zepetoFeedTimer) {
    const existingFeed = getZepetoFeed(KUNCI_GUILD_ID);
    const kunciGuild = readyClient.guilds.cache.get(KUNCI_GUILD_ID);
    if (!existingFeed && kunciGuild) {
      try {
        const channel = await kunciGuild.channels.fetch(KUNCI_ANNOUNCEMENTS_CHANNEL_ID);
        if (!channelWritableByBot(kunciGuild, channel)) throw new Error('announcement_channel_not_writable');
        const baseline = await fetchZepetoArticles();
        setZepetoFeed(KUNCI_GUILD_ID, { channelId: KUNCI_ANNOUNCEMENTS_CHANNEL_ID, seenIds: baseline.map(article => article.id) });
        console.log('zepeto_feed_configured', KUNCI_ANNOUNCEMENTS_CHANNEL_ID, 'historical articles skipped');
      } catch (error) {
        console.error('zepeto_feed_auto_setup_error', String(error?.code ?? error?.message ?? 'unknown').slice(0, 80));
      }
    }
    void pollZepetoFeed().catch(error => console.error('zepeto_feed_poll_error', error?.message ?? 'unknown'));
    zepetoFeedTimer = setInterval(() => void pollZepetoFeed().catch(error => console.error('zepeto_feed_poll_error', error?.message ?? 'unknown')), 15 * 60_000);
    zepetoFeedTimer.unref();
  }
  if (process.env.DATABASE_URL) {
    const connectDatabase = async () => {
      try {
        const result = await initDatabase();
        console.log(`Database: ${result.connected ? 'connected' : 'not connected'}`);
        if (result.connected) {
          const snapshots = await initPostgresJsonPersistence();
          console.log(`PostgreSQL JSON snapshots: ${snapshots.connected ? 'connected' : 'not connected'} (${snapshots.snapshots} found, ${snapshots.restored} restored, ${snapshots.uploaded} uploaded, ${snapshots.backedUp} backed up)`);
        } else {
          setTimeout(() => { persistenceReady = connectDatabase(); }, 60_000).unref();
        }
      } catch (error) {
        console.error('database_init_error', error.message);
        markDatabaseError(error);
        setTimeout(() => { persistenceReady = connectDatabase(); }, 60_000).unref();
      }
    };
    persistenceReady = connectDatabase();
  }
  if (process.env.REGISTER_COMMANDS_ON_START !== 'false') {
    const clientId = process.env.DISCORD_CLIENT_ID || '1545636382318272552';
    const guildId = process.env.DISCORD_GUILD_ID;
    const clearGuildCommands = shouldClearGuildCommands(process.env.NODE_ENV);
    await registerSlashCommands(new REST({ version: '10' }).setToken(token), { clientId, guildId, commands, clearGuildCommands })
      .then(result => {
        setCommandRegistrationState({ ok: true, ...result, syncedAt: new Date().toISOString() });
        console.log(`Registered ${result.globalCount} global slash commands (${result.scopes.join(' and ')}; guild count ${result.guildCount ?? 'n/a'}).`);
      })
      .catch(error => {
        const code = String(error?.code ?? 'registration_error').slice(0, 40);
        setCommandRegistrationState({ ok: false, lastErrorCode: code });
        console.error('command_register_error', code);
      });
  } else {
    setCommandRegistrationState({ ok: null, lastErrorCode: 'registration_disabled' });
  }
  for (const reminder of pendingReminders()) scheduleReminder(reminder);
  for (const event of pendingEventReminders()) scheduleEventReminder(event);
  for (const giveaway of activeGiveaways()) scheduleGiveaway(giveaway);
  void checkBirthdays();
  await Promise.all([...readyClient.guilds.cache.values()].map(guild => updateInviteCache(guild)));
});

function scheduleReminder(reminder) {
  if (reminderTimers.has(reminder.id)) return;
  const wait = Math.max(0, reminder.dueAt - Date.now());
  const timer = setTimeout(async () => {
    if (!hasReminder(reminder.id)) { reminderTimers.delete(reminder.id); return; }
    try {
      const user = await client.users.fetch(reminder.userId);
      await user.send(`⏰ Pengingat: ${reminder.message}`);
      removeReminder(reminder.id, reminder.userId);
      reminderTimers.delete(reminder.id);
    } catch (error) {
      const code = String(error?.code ?? error?.status ?? 'unknown').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      console.error('reminder_delivery_error', code || 'unknown');
      const retry = setTimeout(() => {
        reminderTimers.delete(reminder.id);
        scheduleReminder({ ...reminder, dueAt: Date.now() });
      }, 15 * 60_000);
      retry.unref();
      reminderTimers.set(reminder.id, retry);
    }
  }, wait);
  reminderTimers.set(reminder.id, timer);
}

function updateInviteCache(guild) {
  const previousTask = inviteFetchQueues.get(guild.id) ?? Promise.resolve([]);
  const task = previousTask.catch(() => []).then(async () => {
    const current = await guild.invites.fetch().catch(() => null);
    if (!current) return [];
    const previous = inviteCache.get(guild.id) ?? new Map();
    const changes = inviteUseDeltas(previous, current);
    inviteCache.set(guild.id, new Map(current.map(invite => [invite.code, invite.uses ?? 0])));
    return changes;
  });
  inviteFetchQueues.set(guild.id, task);
  return task.finally(() => { if (inviteFetchQueues.get(guild.id) === task) inviteFetchQueues.delete(guild.id); });
}

function scheduleGiveaway(giveaway) {
  const wait = Math.max(0, giveaway.endsAt - Date.now());
  setTimeout(async () => {
    const result = await deliverGiveawayEnd(giveaway, {
      fetchChannel: channelId => client.channels.fetch(channelId),
      fetchMessage: (channel, messageId) => channel.messages.fetch(messageId),
      chooseWinner: chooseGiveawayWinner,
      prepareEnd: prepareGiveawayEnd,
      cancel: cancelGiveaway,
      finish: finishGiveaway,
      logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
    });
    if (result.retry) setTimeout(() => scheduleGiveaway(result.giveaway ?? giveaway), 60_000).unref();
  }, wait);
}

function scheduleEventReminder(event) {
  const reminderAt = Math.max(Date.now(), event.eventAt - 10 * 60_000);
  const wait = reminderAt - Date.now();
  if (wait > 2_147_000_000) { setTimeout(() => scheduleEventReminder(event), 2_147_000_000); return; }
  setTimeout(async () => {
    const result = await deliverEventReminder(event, {
      fetchChannel: channelId => client.channels.fetch(channelId),
      markSent: markEventReminderSent,
      logError: (name, error) => console.error(name, error?.message ?? 'unknown'),
    });
    if (result.retry) setTimeout(() => scheduleEventReminder(event), 60_000);
  }, Math.max(0, wait));
}

async function checkBirthdays() {
  let current;
  try { current = birthdayDateParts(new Date(), process.env.BOT_TIMEZONE || 'Asia/Jakarta'); }
  catch (error) { console.error('birthday_timezone_error', error.message); current = birthdayDateParts(new Date(), 'UTC'); }
  for (const guild of client.guilds.cache.values()) {
    const channel = guild.systemChannel;
    if (!channel?.isTextBased()) continue;
    for (const [userId, date] of Object.entries(birthdays(guild.id))) {
      if (date !== current.date || hasBirthdayAnnouncement(guild.id, userId, current.year)) continue;
      const sent = await channel.send({ content: `🎂 Selamat ulang tahun <@${userId}>! Semoga harimu menyenangkan dari keluarga **${guild.name}**.`, allowedMentions: { users: [userId] } }).catch(() => null);
      if (sent) markBirthdayAnnounced(guild.id, userId, current.year);
    }
  }
  setTimeout(() => { void checkBirthdays(); }, 60_000);
}

client.on(Events.GuildMemberAdd, async member => {
  try { writeAudit(member.guild.id, 'join', member.client.user.id, member.id, 'member joined'); }
  catch (error) { console.error('join_audit_error', error.message); }
  const recentJoins = joinWindows.record(member.guild.id);
  if (recentJoins >= 10) {
    try { writeAudit(member.guild.id, 'anti_raid_alert', client.user.id, member.id, `${recentJoins} joins in 30 seconds`); }
    catch (error) { console.error('anti_raid_audit_error', error.message); }
    const alertChannel = member.guild.systemChannel;
    if (alertChannel?.isTextBased()) await alertChannel.send({ content: `⚠️ **Anti-raid alert:** ${recentJoins} member baru terdeteksi dalam 30 detik. Staff, periksa audit log dan aktifkan verification/lockdown bila perlu.`, allowedMentions: { parse: [] } }).catch(() => {});
  }
  await processMemberJoin(member, {
    getInviteChanges: updateInviteCache,
    incrementInviteCount,
    getAutoRole,
    roleAssignableByBot,
    getWelcomeChannel,
    recordAudit: writeAudit,
    logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
  });
});

client.on(Events.GuildMemberRemove, async member => {
  await processMemberLeave(member, {
    getGoodbyeChannel,
    recordAudit: writeAudit,
    logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
  });
});

client.on(Events.GuildMemberUpdate, (oldMember, newMember) => {
  const before = new Set(oldMember.roles.cache.keys()); const after = new Set(newMember.roles.cache.keys());
  const added = [...after].filter(id => !before.has(id)); const removed = [...before].filter(id => !after.has(id));
  if (added.length || removed.length) writeAuditSafely(newMember.guild.id, 'role_change', newMember.client.user.id, newMember.id, `added:${added.join(',')} removed:${removed.join(',')}`);
});

client.on(Events.MessageCreate, async message => {
  if (!message.guild || message.author.bot || !message.member) return;
  const key = `${message.guild.id}:${message.author.id}`; const now = Date.now();
  if (canRewardActivityXp(key, now)) {
    const oldXp = account(message.author.id, message.guild.id).xp;
    const updated = gainXp(message.author.id, 2, message.guild.id);
    if (updated.level > Math.floor(oldXp / 100) + 1) void syncLevelReward(message.member, updated.level);
  }
  const recentCount = spamWindows.record(key, now);
  const automodExempt = isAutomodExempt(message.member);
  const massMention = message.mentions.users.size >= 5 || message.mentions.everyone;
  const phishing = Boolean(message.content) && suspiciousUrl.test(message.content);
  const action = automodExempt ? null : classifyAutomod({ recentCount: recentCount, massMention, phishing });
  if (action === 'phishing') {
    const deleted = await message.delete().then(() => true).catch(() => false);
    writeAuditSafely(message.guild.id, 'auto_phishing', client.user.id, message.author.id, deleted ? 'suspicious URL removed' : 'suspicious URL detected; message deletion failed');
  }
  if (action && message.member.moderatable && moderationCooldown.consume(key, now)) {
    const reason = action === 'phishing' ? 'KUNCI anti phishing' : action === 'mass_mention' ? 'KUNCI anti mass-mention' : 'KUNCI anti-spam burst';
    const type = action === 'mass_mention' ? 'auto_mass_mention' : action === 'spam' ? 'auto_spam' : 'auto_phishing';
    try {
      await message.member.timeout(60_000, reason);
      writeAuditSafely(message.guild.id, type, client.user.id, message.author.id, '60 second timeout applied');
    } catch (error) {
      const code = String(error?.code ?? error?.status ?? 'unknown').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      writeAuditSafely(message.guild.id, type, client.user.id, message.author.id, `60 second timeout failed (code:${code || 'unknown'})`);
      console.error('automod_timeout_error', code || 'unknown');
    }
  }
});

client.on(Events.MessageReactionAdd, createStarboardReactionHandler({
  getChannelId: getStarboardChannel,
  resolveChannel: (guild, channelId) => guild.channels.cache.get(channelId),
  hasPosted: hasStarboardPost,
  markPosted: markStarboardPosted,
  onPersistenceError: error => console.error('starboard_persistence_error', String(error?.code ?? 'unknown').slice(0, 40)),
}));

client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  if (trackVoiceActivity(oldState, newState)) {
    const oldXp = account(newState.id, newState.guild.id).xp;
    const result = gainXp(newState.id, 25, newState.guild.id);
    if (result.level > Math.floor(oldXp / 100) + 1) void newState.guild.members.fetch(newState.id).then(member => syncLevelReward(member, result.level)).catch(() => {});
    writeAuditSafely(newState.guild.id, 'voice_xp', client.user.id, newState.id, `+25 XP level ${result.level}`);
  }
});

client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isButton() && interaction.customId.startsWith('kunci-selfrole:')) {
    try {
      if (!interaction.inGuild()) { await interaction.reply({ content: 'Panel role ini hanya tersedia di server asal.', ephemeral: true }); return; }
      const roleId = parseSelfRoleButton(interaction.customId, interaction.guildId);
      const role = roleId ? interaction.guild.roles.cache.get(roleId) : null;
      if (!isSelfRole(role) || !roleAssignableByBot(interaction.guild, role)) {
        await interaction.reply({ content: 'Role ini tidak tersedia untuk self-service atau bot tidak memiliki izin/hierarki yang diperlukan.', ephemeral: true }); return;
      }
      const member = await interaction.guild.members.fetch(interaction.user.id);
      const result = await toggleSelfRole(member, role, {
        recordAudit: writeAudit,
        logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
      });
      await interaction.reply({ content: result.action === 'removed' ? `✅ Role **${role.name}** dilepas.` : `✅ Role **${role.name}** ditambahkan.`, ephemeral: true });
    } catch (error) {
      console.error('selfrole_button_error', String(error?.code ?? 'unknown'));
      if (!interaction.replied && !interaction.deferred) await interaction.reply({ content: 'Role belum bisa diubah. Periksa izin bot dan hierarki role.', ephemeral: true }).catch(() => {});
    }
    return;
  }
  if (!interaction.isChatInputCommand()) return;
  try {
    await persistenceReady;
    if (!hasCommandPermission(interaction, interaction.commandName)) {
      const permission = requiredInteractionPermission(interaction);
      await interaction.reply({ content: `Command ini memerlukan izin Discord **${permission}**.`, ephemeral: true });
      return;
    }
    if (interaction.commandName === 'ping') {
      await interaction.reply(`Pong! ${client.ws.ping}ms`);
      return;
    }
    if (interaction.commandName === 'help') {
      await interaction.reply({ content: buildHelpMessage(commands), allowedMentions: { parse: [] } });
      return;
    }
    if (interaction.commandName === 'ask') {
      await interaction.deferReply();
      try {
        const result = await askOpenRouter(interaction.options.getString('question', true), interaction.user.id);
        await interaction.editReply(result.configured ? result.text : 'OpenRouter belum dikonfigurasi. Isi OPENROUTER_API_KEY di environment bot.');
      } catch (error) {
        console.error('openrouter_error', error);
        await interaction.editReply('AI sedang tidak tersedia. Coba lagi nanti.');
      }
      return;
    }
    if (['chat', 'translate', 'summarize', 'explain'].includes(interaction.commandName)) {
      await interaction.deferReply();
      const name = interaction.commandName;
      const input = name === 'translate'
        ? `Terjemahkan ke ${interaction.options.getString('language', true)}:\n${interaction.options.getString('text', true)}`
        : name === 'summarize'
          ? `Ringkas teks berikut dalam poin-poin singkat:\n${interaction.options.getString('text', true)}`
          : name === 'explain'
            ? `Jelaskan topik berikut untuk pemula dengan contoh:\n${interaction.options.getString('topic', true)}`
            : interaction.options.getString('message', true);
      try {
        const result = await askOpenRouter(input, interaction.user.id);
        await interaction.editReply(result.configured ? result.text : 'OpenRouter belum dikonfigurasi.');
      } catch (error) {
        console.error('openrouter_error', error);
        await interaction.editReply('AI sedang tidak tersedia. Coba lagi nanti.');
      }
      return;
    }
    if (interaction.commandName === 'forgetme') { forgetMemoryForUser(interaction.user.id); await interaction.reply({ content: '✅ Semua riwayat AI kamu di server mana pun sudah dihapus.', ephemeral: true }); return; }
    if (interaction.commandName === 'memory') {
      const action = interaction.options.getSubcommand();
      if (action === 'status') {
        await interaction.reply({ content: isMemoryEnabled(interaction.user.id) ? 'Penyimpanan riwayat AI aktif. Gunakan `/memory disable` untuk mematikan dan menghapus riwayat yang tersimpan.' : 'Penyimpanan riwayat AI nonaktif. Percakapan baru tidak disimpan.', ephemeral: true }); return;
      }
      if (action === 'disable') {
        setMemoryEnabled(interaction.user.id, false); forgetMemoryForUser(interaction.user.id);
        await interaction.reply({ content: '✅ Penyimpanan riwayat AI dimatikan dan riwayat lama kamu dihapus di semua server.', ephemeral: true }); return;
      }
      setMemoryEnabled(interaction.user.id, true);
      await interaction.reply({ content: '✅ Penyimpanan riwayat AI diaktifkan kembali untuk percakapan berikutnya.', ephemeral: true }); return;
    }
    if (interaction.commandName === 'verification') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'set') { const role = interaction.options.getRole('role', true); if (!roleAssignableByBot(interaction.guild, role)) { await interaction.reply({ content: 'Bot perlu Manage Roles dan role verifikasi harus berada di bawah role tertinggi bot.', ephemeral: true }); return; } setVerificationRole(interaction.guildId, role.id); const audited = writeAuditSafely(interaction.guildId, 'verification_role_set', interaction.user.id, role.id, role.name); await interaction.reply(`✅ Role verifikasi disimpan. Member dapat memakai \/verify.${auditNotice(audited)}`); }
      else if (sub === 'disable') { clearVerificationRole(interaction.guildId); const audited = writeAuditSafely(interaction.guildId, 'verification_disabled', interaction.user.id, null); await interaction.reply(`✅ Sistem verifikasi dimatikan.${auditNotice(audited)}`); }
      else { const roleId = getVerificationRole(interaction.guildId); await interaction.reply(roleId ? `Role verifikasi: <@&${roleId}>` : 'Role verifikasi belum diatur.'); }
      return;
    }
    if (interaction.commandName === 'starboard') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'set') { const channel = interaction.options.getChannel('channel', true); if (!channelWritableByBot(interaction.guild, channel)) { await interaction.reply({ content: 'Bot perlu akses View Channel dan Send Messages pada kanal starboard.', ephemeral: true }); return; } setStarboardChannel(interaction.guildId, channel.id); const audited = writeAuditSafely(interaction.guildId, 'starboard_channel_set', interaction.user.id, channel.id, channel.name); await interaction.reply(`✅ Starboard disimpan. Pesan dengan 5 ⭐ akan diposting di kanal tersebut.${auditNotice(audited)}`); }
      else if (sub === 'disable') { clearStarboardChannel(interaction.guildId); const audited = writeAuditSafely(interaction.guildId, 'starboard_disabled', interaction.user.id, null); await interaction.reply(`✅ Starboard dimatikan.${auditNotice(audited)}`); }
      else { const channelId = getStarboardChannel(interaction.guildId); await interaction.reply(channelId ? `Kanal starboard: <#${channelId}>` : 'Starboard belum diatur.'); }
      return;
    }
    if (interaction.commandName === 'zepetofeed') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'preview') {
        await interaction.deferReply({ ephemeral: true });
        try {
          const articles = await fetchZepetoArticles();
          const latest = articles.slice(-4).reverse();
          await interaction.editReply(latest.length ? latest.map(item => `**${item.kind}** · ${item.title}\n${item.url}`).join('\n\n') : 'Feed resmi belum memiliki artikel.');
        } catch (error) {
          console.error('zepeto_feed_preview_error', error?.message ?? 'unknown');
          await interaction.editReply('Feed ZEPETO sedang tidak dapat diakses. Coba lagi nanti.');
        }
        return;
      }
      if (sub === 'set') {
        const channel = interaction.options.getChannel('channel', true);
        if (!channelWritableByBot(interaction.guild, channel)) { await interaction.reply({ content: 'Bot perlu akses View Channel dan Send Messages pada kanal pengumuman.', ephemeral: true }); return; }
        await interaction.deferReply({ ephemeral: true });
        try {
          const baseline = await fetchZepetoArticles();
          setZepetoFeed(interaction.guildId, { channelId: channel.id, seenIds: baseline.map(article => article.id) });
          const audited = writeAuditSafely(interaction.guildId, 'zepeto_feed_enabled', interaction.user.id, channel.id, channel.name);
          await interaction.editReply(`✅ Feed resmi ZEPETO aktif di <#${channel.id}>. Arsip lama dilewati; pengumuman dan update baru akan diperiksa tiap 15 menit.${auditNotice(audited)}`);
        } catch (error) {
          console.error('zepeto_feed_setup_error', error?.message ?? 'unknown');
          await interaction.editReply('Feed resmi ZEPETO belum dapat dijangkau. Belum ada perubahan konfigurasi; coba lagi nanti.');
        }
      } else if (sub === 'disable') {
        clearZepetoFeed(interaction.guildId);
        const audited = writeAuditSafely(interaction.guildId, 'zepeto_feed_disabled', interaction.user.id, null);
        await interaction.reply({ content: `✅ Feed ZEPETO dimatikan.${auditNotice(audited)}`, ephemeral: true });
      } else {
        const feed = getZepetoFeed(interaction.guildId);
        await interaction.reply({ content: feed?.channelId ? `Feed ZEPETO aktif di <#${feed.channelId}>. Pemeriksaan berjalan tiap 15 menit.` : feed?.disabled ? 'Feed ZEPETO sedang dimatikan.' : 'Feed ZEPETO belum diatur. Staff dapat memakai `/zepetofeed set`.', ephemeral: true });
      }
      return;
    }
    if (interaction.commandName === 'verify') {
      const roleId = getVerificationRole(interaction.guildId); const role = roleId ? interaction.guild.roles.cache.get(roleId) : null;
      if (!role) { await interaction.reply({ content: 'Sistem verifikasi belum dikonfigurasi staff.', ephemeral: true }); return; }
      if (!hasEffectiveVerificationRole(getAutoRole(interaction.guildId), roleId)) { await interaction.reply({ content: 'Verifikasi belum efektif: role ini juga diberikan otomatis saat member bergabung. Staff perlu memilih role verifikasi berbeda dan membatasi kanal anggota untuk role tersebut.', ephemeral: true }); return; }
      if (!roleAssignableByBot(interaction.guild, role)) { await interaction.reply({ content: 'Bot tidak memiliki izin atau role verifikasi tidak aman/berada terlalu tinggi.', ephemeral: true }); return; }
      await interaction.member.roles.add(role, 'Member self-verification'); const audited = writeAuditSafely(interaction.guildId, 'verification_completed', interaction.user.id, interaction.user.id, `role:${role.id}`); await interaction.reply({ content: `✅ Kamu berhasil diverifikasi dengan role ${role}.${auditNotice(audited)}`, ephemeral: true });
      return;
    }
    if (interaction.commandName === 'serverinfo') {
      if (!interaction.guild) {
        await interaction.reply({ content: 'Command ini hanya tersedia di server.', ephemeral: true });
        return;
      }
      await interaction.reply({
        content: `**${interaction.guild.name}**\nMember: ${interaction.guild.memberCount}\nID: ${interaction.guild.id}`,
      });
      return;
    }
    if (interaction.commandName === 'userinfo') {
      const member = interaction.options.getMember('member') ?? interaction.member;
      const user = member?.user ?? interaction.user;
      await interaction.reply(`**${user.tag}**\nID: ${user.id}\nAkun dibuat: <t:${Math.floor(user.createdTimestamp / 1000)}:D>`);
      return;
    }
    if (interaction.commandName === 'invites') {
      const count = inviteCount(interaction.guildId, interaction.user.id);
      await interaction.reply(`📨 ${interaction.user} berhasil mengundang **${count}** member yang terdeteksi.`);
      return;
    }
    if (interaction.commandName === 'profile') {
      const member = interaction.options.getMember('member') ?? interaction.member; const user = member?.user ?? interaction.user; const data = account(user.id, interaction.guildId);
      await interaction.reply(`**Profil ${user.tag}**\nID: ${user.id}\nBergabung: ${member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : 'Tidak tersedia'}\nLevel: ${data.level} | XP: ${data.xp}\nKUNCI Coin: ${data.coins}`);
      return;
    }
    if (interaction.commandName === 'memberstats') {
      const member = interaction.options.getMember('member') ?? interaction.member; const user = member.user; const accountData = account(user.id, interaction.guildId);
      await interaction.reply(`**Statistik ${user.tag}**\nJoin: ${member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : 'n/a'}\nAkun dibuat: <t:${Math.floor(user.createdTimestamp / 1000)}:R>\nRole: ${member.roles.cache.filter(role => role.id !== interaction.guild.id).map(role => role.name).join(', ') || 'Tidak ada'}\nLevel ${accountData.level} • ${accountData.xp} XP`);
      return;
    }
    if (interaction.commandName === 'serverstats') {
      const guild = interaction.guild; await interaction.reply(`**${guild.name}**\nMember: ${guild.memberCount}\nRole: ${guild.roles.cache.size}\nChannel: ${guild.channels.cache.size}\nEmoji: ${guild.emojis.cache.size}\nSticker: ${guild.stickers.cache.size}`);
      return;
    }
    if (interaction.commandName === 'achievements') {
      const badges = achievements(interaction.user.id, interaction.guildId); await interaction.reply(badges.length ? `🏅 Achievement: ${badges.join(', ')}` : 'Belum ada achievement. Capai XP atau kumpulkan coin untuk mendapat badge.');
      return;
    }
    if (interaction.commandName === 'mission') {
      const sub = interaction.options.getSubcommand(); const weekly = sub === 'weekly' || sub === 'weeklyclaim'; const period = weekly ? 'weekly' : 'daily'; const result = (sub === 'claim' || sub === 'weeklyclaim') ? claimMission(interaction.user.id, period, interaction.guildId) : null;
      if (result?.ok) {
        const oldLevel = Math.floor((result.xp - result.reward.xp) / 100) + 1;
        const newLevel = Math.floor(result.xp / 100) + 1;
        if (newLevel > oldLevel && interaction.guild) {
          const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
          await syncLevelReward(member, newLevel);
        }
        await interaction.reply(`✅ ${period} mission selesai: +${result.reward.coins} coin dan +${result.reward.xp} XP. Saldo: ${result.coins}.`);
      }
      else if (result?.reason === 'incomplete') await interaction.reply(`🎯 Progress ${period} mission: **${result.progress}/${result.goal}** aktivitas ber-XP. Selesaikan aktivitas di server dulu.`);
      else if (result) await interaction.reply(`⏳ ${period} mission sudah diklaim.`);
      else { const state = mission(interaction.user.id, period, interaction.guildId); const reward = weekly ? '300 coin + 100 XP' : '75 coin + 25 XP'; await interaction.reply(`🎯 ${weekly ? 'Weekly' : 'Daily'} mission: ${state.task}. Progress: **${state.progress}/${state.goal}**. Status: **${state.claimed ? 'selesai' : 'berjalan'}**\nReward: ${reward}.`); }
      return;
    }
    if (interaction.commandName === 'avatar') {
      const user = interaction.options.getUser('member') ?? interaction.user;
      await interaction.reply(user.displayAvatarURL({ size: 1024, extension: 'png' }));
      return;
    }
    if (interaction.commandName === 'banner') {
      const user = interaction.options.getUser('member') ?? interaction.user;
      const fetched = await client.users.fetch(user.id, { force: true });
      await interaction.reply(fetched.bannerURL({ size: 1024, extension: 'png' }) ?? `Member ${fetched.tag} belum memiliki banner profil.`);
      return;
    }
    if (interaction.commandName === 'meme') {
      await interaction.deferReply();
      const response = await fetch('https://meme-api.com/gimme', { signal: AbortSignal.timeout(10_000) });
      const data = await response.json();
      if (!response.ok || !data?.url) throw new Error('Meme provider unavailable');
      await interaction.editReply(`🤣 **${data.title || 'Meme'}**\n${data.url}`);
      return;
    }
    if (interaction.commandName === 'gif') {
      await interaction.deferReply();
      const query = interaction.options.getString('query', true);
      const tenorKey = process.env.TENOR_API_KEY;
      let result = null;
      if (tenorKey) {
        try {
          const url = new URL('https://tenor.googleapis.com/v2/search');
          url.search = new URLSearchParams({ q: query, key: tenorKey, client_key: 'kunci-bot', limit: '8', media_filter: 'gif' });
          const response = await fetch(url, { signal: AbortSignal.timeout(8_000) });
          const data = response.ok ? await response.json() : {};
          const rows = Array.isArray(data.results) ? data.results : [];
          const matches = rows.map(row => row?.media_formats?.gif?.url).filter(value => {
            try { return typeof value === 'string' && new URL(value).protocol === 'https:'; } catch { return false; }
          });
          if (matches.length) result = { url: matches[Math.floor(Math.random() * matches.length)], source: 'Tenor' };
        } catch { /* Fall through to the keyless provider. */ }
      }
      result ??= await findGifSnapGif(query).catch(() => null);
      if (!result) {
        const commonsUrl = await findCommonsGif(query).catch(() => null);
        if (commonsUrl) result = { url: commonsUrl, source: 'Wikimedia Commons' };
      }
      await interaction.editReply(result ? { content: `🎞️ ${result.url}\nSumber: ${result.source}`, allowedMentions: { parse: [] } } : 'GIF belum tersedia untuk kata kunci itu. Coba kata kunci lain.',);
      return;
    }
    if (interaction.commandName === 'balance') {
      await interaction.reply(`💰 **${interaction.user.username}**: ${account(interaction.user.id, interaction.guildId).coins} KUNCI Coin`);
      return;
    }
    if (interaction.commandName === 'rank') {
      const user = account(interaction.user.id, interaction.guildId);
      await interaction.reply(`🏆 **${interaction.user.username}** — Level **${user.level}**, XP **${user.xp}/ ${(user.level) * 100}**`);
      return;
    }
    if (interaction.commandName === 'leaderboard') {
      const category = interaction.options.getString('category') || 'xp';
      const rows = leaderboard(interaction.guildId, category);
      const content = rows.map(([id, user], i) => category === 'coins' ? `${i + 1}. <@${id}> — ${user.coins ?? 0} KUNCI Coin` : `${i + 1}. <@${id}> — Level ${user.level ?? 1} (${user.xp ?? 0} XP)`).join('\n');
      await interaction.reply({ content: content || 'Leaderboard masih kosong.', allowedMentions: { parse: [] } });
      return;
    }
    if (interaction.commandName === 'inventory') {
      const items = inventory(interaction.user.id, interaction.guildId);
      await interaction.reply({ content: items.length ? `🎒 ${items.map(item => item.name).join('\n')}` : '🎒 Inventory kamu masih kosong.', ephemeral: true });
      return;
    }
    if (interaction.commandName === 'shop') {
      await interaction.reply(shop().map(item => `**${item.id}** — ${item.name}: ${item.price} KUNCI Coin`).join('\n'));
      return;
    }
    if (interaction.commandName === 'transfer') {
      const target = interaction.options.getUser('member', true); const amount = interaction.options.getInteger('amount', true);
      const result = transfer(interaction.user.id, target.id, amount, interaction.guildId);
      await interaction.reply({ content: result.ok ? `✅ ${amount} KUNCI Coin dikirim ke ${target}. Saldo kamu: ${result.coins}.` : result.reason === 'insufficient' ? `Saldo tidak cukup (saldo: ${result.coins}).` : 'Transfer tidak valid.', ephemeral: !result.ok });
      return;
    }
    if (interaction.commandName === 'claim') {
      const result = claim(interaction.user.id, 'daily', 25, interaction.guildId);
      await interaction.reply(result.ok ? `🎁 Bonus komunitas: **${result.amount}** KUNCI Coin.` : `⏳ Bonus sudah diklaim. Coba lagi dalam ${Math.ceil(result.wait / 3_600_000)} jam.`);
      return;
    }
    if (interaction.commandName === 'buy') {
      const result = buy(interaction.user.id, interaction.options.getString('item', true), interaction.guildId);
      await interaction.reply({ content: result.ok ? `✅ Membeli ${result.item.name}. Saldo: ${result.coins}.` : 'Item tidak ditemukan atau saldo tidak cukup.', ephemeral: !result.ok });
      return;
    }
    if (interaction.commandName === 'use') {
      const result = useItem(interaction.user.id, interaction.options.getString('item', true), interaction.guildId);
      if (!result.ok) {
        const message = result.reason === 'not_owned' ? 'Item itu tidak ada di inventory kamu.' : 'Item itu tidak dapat digunakan.';
        await interaction.reply({ content: message, ephemeral: true }); return;
      }
      if (result.level > result.oldLevel && interaction.guild) {
        const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
        await syncLevelReward(member, result.level);
      }
      const rewards = [result.xp ? `+${result.xp} XP` : '', result.coins ? `+${result.coins} KUNCI Coin` : ''].filter(Boolean).join(' dan ');
      await interaction.reply({ content: `✅ ${result.item} digunakan: ${rewards}. Saldo ${result.balance} Coin; level ${result.level}.`, ephemeral: true });
      return;
    }
    if (['emojilist', 'emoji'].includes(interaction.commandName)) {
      const category = interaction.options.getString('category');
      const emojis = filterEmojiCategory([...(interaction.guild?.emojis.cache.values() ?? [])], category);
      const label = category ? ` kategori **${category.toUpperCase()}**` : '';
      await interaction.reply(emojis.length ? `Emoji${label} (pencocokan dari nama):\n${emojis.map(e => `${e} (${e.name})`).join(' ').slice(0, 1800)}` : category ? `Belum ada emoji dengan penanda nama untuk kategori **${category.toUpperCase()}**.` : 'Belum ada emoji custom di server ini.');
      return;
    }
    if (interaction.commandName === 'randomemoji') {
      const category = interaction.options.getString('category');
      const emojis = filterEmojiCategory([...(interaction.guild?.emojis.cache.values() ?? [])], category);
      await interaction.reply(emojis.length ? `${emojis[Math.floor(Math.random() * emojis.length)]}` : category ? `Belum ada emoji dengan penanda nama untuk kategori **${category.toUpperCase()}**.` : 'Belum ada emoji custom di server ini.');
      return;
    }
    if (['randomsticker', 'sticker'].includes(interaction.commandName)) {
      const category = interaction.options.getString('category');
      const stickers = filterEmojiCategory([...(interaction.guild?.stickers.cache.values() ?? [])], category);
      await interaction.reply(stickers.length ? stickers[Math.floor(Math.random() * stickers.length)].url : category ? `Belum ada sticker dengan penanda nama untuk kategori **${category.toUpperCase()}**.` : 'Belum ada sticker server yang tersedia.');
      return;
    }
    if (interaction.commandName === 'addemoji') {
      if (!interaction.guild) { await interaction.reply({ content: 'Command ini hanya tersedia di server.', ephemeral: true }); return; }
      const name = interaction.options.getString('name', true);
      if (!isValidEmojiName(name)) { await interaction.reply({ content: 'Nama emoji harus 2–32 karakter: huruf, angka, atau garis bawah.', ephemeral: true }); return; }
      await interaction.deferReply({ ephemeral: true });
      try {
        const attachment = await downloadEmojiAsset(interaction.options.getString('url', true));
        const emoji = await interaction.guild.emojis.create({ attachment, name });
        await interaction.editReply(`✅ Emoji ${emoji} berhasil ditambahkan.`);
      } catch (error) {
        const messages = {
          invalid_url: 'URL gambar tidak valid.', https_required: 'Gunakan URL HTTPS tanpa kredensial dan port khusus.',
          invalid_host: 'Host URL tidak diizinkan.', dns_failed: 'Host gambar tidak dapat diperiksa.',
          public_address_required: 'URL harus mengarah ke host publik.', request_timeout: 'Server gambar terlalu lama merespons.',
          request_failed: 'Gambar gagal diunduh.', response_not_ok: 'Server gambar tidak mengirim respons yang valid.',
          unsupported_image_type: 'Gunakan gambar PNG, JPEG, GIF, atau WebP.', file_too_large: 'Ukuran gambar maksimal 8 MB.',
          invalid_image: 'Isi file tidak cocok dengan tipe gambar yang dipilih.',
        };
        console.error('addemoji_error', String(error?.code ?? error?.message ?? 'unknown').slice(0, 60));
        await interaction.editReply(messages[error?.message] || 'Emoji belum dapat ditambahkan. Periksa izin Manage Expressions dan batas emoji server.');
      }
      return;
    }
    if (interaction.commandName === 'role') {
      const target = interaction.options.getMember('member', true); const role = interaction.options.getRole('role', true); const action = interaction.options.getSubcommand();
      if (!roleAssignableByBot(interaction.guild, role) || !canActOnMember(interaction, target) || !canManageRole(interaction, role)) { await interaction.reply({ content: 'Izin atau hierarki role Discord tidak mengizinkan tindakan ini.', ephemeral: true }); return; }
      await interaction.deferReply();
      if (action === 'add') await target.roles.add(role, `Requested by ${interaction.user.tag}`); else await target.roles.remove(role, `Requested by ${interaction.user.tag}`);
      const audited = writeAuditSafely(interaction.guildId, `role_${action}`, interaction.user.id, target.id, role.name);
      await interaction.editReply(`✅ Role **${role.name}** berhasil ${action === 'add' ? 'ditambahkan ke' : 'dihapus dari'} ${target}.${auditNotice(audited)}`);
      return;
    }
    if (interaction.commandName === 'selfrole') {
      const role = interaction.options.getRole('role', true); const member = interaction.member;
      if (!isSelfRole(role)) { await interaction.reply({ content: 'Role self-service harus diberi nama dengan awalan `self-` atau `self:`.', ephemeral: true }); return; }
      if (!roleAssignableByBot(interaction.guild, role) || !canManageRole(interaction, role)) { await interaction.reply({ content: 'Role tidak bisa dikelola berdasarkan izin atau hierarki Discord.', ephemeral: true }); return; }
      const removing = member.roles.cache.has(role.id);
      await interaction.deferReply({ ephemeral: true });
      if (removing) await member.roles.remove(role, 'Self-role removal');
      else await member.roles.add(role, 'Self-role assignment');
      const audited = writeAuditSafely(interaction.guildId, removing ? 'selfrole_remove' : 'selfrole_add', interaction.user.id, role.id, role.name);
      await interaction.editReply({ content: `✅ Role **${role.name}** ${removing ? 'dihapus' : 'ditambahkan'}.${auditNotice(audited)}` });
      return;
    }
    if (interaction.commandName === 'rolepanel') {
      if (!interaction.guild || !interaction.memberPermissions?.has('ManageRoles')) { await interaction.reply({ content: 'Panel role hanya dapat dibuat staff dengan Manage Roles.', ephemeral: true }); return; }
      const roles = ['role1', 'role2', 'role3', 'role4', 'role5'].map(name => interaction.options.getRole(name)).filter(Boolean);
      if (roles.some(role => !isSelfRole(role))) { await interaction.reply({ content: 'Semua role panel harus memakai awalan `self-` atau `self:`.', ephemeral: true }); return; }
      if (roles.some(role => !roleAssignableByBot(interaction.guild, role))) { await interaction.reply({ content: 'Bot perlu Manage Roles dan semua role panel harus berada di bawah role tertinggi bot.', ephemeral: true }); return; }
      try {
        await interaction.deferReply();
        const components = [createSelfRolePanelRow(interaction.guildId, roles)];
        await interaction.editReply({ content: 'Pilih role komunitas yang kamu inginkan. Tekan tombol pada role yang sudah dimiliki untuk melepasnya.', components, allowedMentions: { parse: [] } });
        const audited = writeAuditSafely(interaction.guildId, 'selfrole_panel_create', interaction.user.id, null, roles.map(role => role.id).join(','));
        if (!audited) await interaction.editReply({ content: `Panel role berhasil dibuat.${auditNotice(false)}`, components });
      } catch (error) {
        if (interaction.deferred || interaction.replied) await interaction.editReply({ content: 'Panel role tidak dapat dibuat. Periksa role yang dipilih.' }).catch(() => {});
        else await interaction.reply({ content: 'Panel role tidak dapat dibuat. Periksa role yang dipilih.', ephemeral: true }).catch(() => {});
      }
      return;
    }
    if (interaction.commandName === 'autorole') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'disable') { clearAutoRole(interaction.guildId); const audited = writeAuditSafely(interaction.guildId, 'autorole_disabled', interaction.user.id, null); await interaction.reply({ content: `✅ Auto-role dimatikan.${auditNotice(audited)}`, ephemeral: true }); return; }
      if (sub === 'status') { const id = getAutoRole(interaction.guildId); await interaction.reply({ content: id ? `Auto-role aktif: <@&${id}>` : 'Auto-role belum diatur.', ephemeral: true }); return; }
      const role = interaction.options.getRole('role', true); if (!roleAssignableByBot(interaction.guild, role)) { await interaction.reply({ content: 'Bot perlu Manage Roles dan role auto-role harus berada di bawah role tertinggi bot.', ephemeral: true }); return; }
      setAutoRole(interaction.guildId, role.id); const audited = writeAuditSafely(interaction.guildId, 'autorole_set', interaction.user.id, role.id, role.name); await interaction.reply({ content: `✅ Auto-role diatur ke **${role.name}**.${auditNotice(audited)}`, ephemeral: true }); return;
    }
    if (interaction.commandName === 'levelrole') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'list') {
        const rewards = getLevelRewards(interaction.guildId);
        await interaction.reply({ content: rewards.length ? rewards.map(row => `Level ${row.level}: <@&${row.roleId}>`).join('\n') : 'Belum ada role reward level.', ephemeral: true });
        return;
      }
      const level = interaction.options.getInteger('level', true);
      if (sub === 'remove') {
        clearLevelReward(interaction.guildId, level);
        const audited = writeAuditSafely(interaction.guildId, 'level_reward_remove', interaction.user.id, null, `level:${level}`);
        await interaction.reply({ content: `Reward level ${level} dihapus dari konfigurasi. Role yang sudah dimiliki member tidak dihapus otomatis.${auditNotice(audited)}`, ephemeral: true });
        return;
      }
      const role = interaction.options.getRole('role', true);
      if (!roleAssignableByBot(interaction.guild, role) || !canManageRole(interaction, role)) {
        await interaction.reply({ content: 'Role tidak bisa dikelola berdasarkan permission atau hierarki Discord.', ephemeral: true });
        return;
      }
      setLevelReward(interaction.guildId, level, role.id);
      const audited = writeAuditSafely(interaction.guildId, 'level_reward_set', interaction.user.id, role.id, `level:${level} role:${role.name}`);
      await interaction.reply({ content: `✅ Role **${role.name}** akan diberikan mulai level ${level}. Role reward level lebih rendah yang dikonfigurasi akan diganti.${auditNotice(audited)}`, ephemeral: true });
      return;
    }
    if (interaction.commandName === 'lfg') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'create') { const row = createLfg(interaction.guildId, interaction.user.id, interaction.options.getString('game', true), interaction.options.getString('details', true)); await interaction.reply({ content: `🎮 LFG dibuat untuk **${row.game}**: ${row.details}\nID: \`${row.id}\``, allowedMentions: { parse: [] } }); }
      else if (sub === 'list') { const rows = listLfg(interaction.guildId).slice(-10); await interaction.reply({ content: rows.length ? rows.map(row => `🎮 <@${row.userId}> — **${row.game}**: ${row.details} — ${row.participants?.length ?? 0} tertarik — ID \`${row.id}\``).join('\n') : 'Belum ada posting LFG.', allowedMentions: { parse: [] } }); }
      else {
        const id = interaction.options.getString('id', true);
        const result = sub === 'join' ? joinLfg(interaction.guildId, id, interaction.user.id) : sub === 'leave' ? leaveLfg(interaction.guildId, id, interaction.user.id) : closeLfg(interaction.guildId, id, interaction.user.id);
        const success = sub === 'join' ? `✅ Minat kamu dicatat untuk LFG **${result.row?.game}**.` : sub === 'leave' ? 'Minat kamu sudah dibatalkan.' : 'Posting LFG kamu ditutup.';
        const failures = { not_found: 'Posting LFG tidak ditemukan.', closed: 'Posting LFG sudah ditutup.', already_joined: 'Minat kamu sudah tercatat.', not_joined: 'Kamu belum bergabung pada posting ini.', not_owner: 'Hanya pembuat posting yang dapat menutupnya.' };
        await interaction.reply({ content: result.ok ? success : failures[result.reason], ephemeral: !result.ok, allowedMentions: { parse: [] } });
      }
      return;
    }
    if (interaction.commandName === 'squad') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'create') {
        const result = createSquad(interaction.guildId, interaction.user.id, interaction.options.getString('name', true), interaction.options.getString('game', true), interaction.options.getInteger('capacity') ?? 5);
        if (!result.ok) { await interaction.reply({ content: result.reason === 'already_owns' ? `Kamu sudah punya squad terbuka: \`${result.row.id}\`.` : 'Nama, game, atau kapasitas squad tidak valid.', ephemeral: true }); return; }
        await interaction.reply(`🛡️ Squad **${result.row.name}** untuk **${result.row.game}** dibuat. Kapasitas ${result.row.capacity}, ID \`${result.row.id}\`. Owner otomatis menjadi anggota.`);
      } else if (sub === 'list') {
        const rows = listSquads(interaction.guildId).filter(row => row.status === 'open').slice(-15);
        await interaction.reply(rows.length ? rows.map(row => `🛡️ **${row.name}** — ${row.game} — ${row.members.length}/${row.capacity} — owner <@${row.ownerId}> — ID \`${row.id}\``).join('\n') : 'Belum ada squad terbuka.');
      } else if (sub === 'join') {
        const result = joinSquad(interaction.guildId, interaction.options.getString('id', true), interaction.user.id);
        const messages = { not_found: 'Squad tidak ditemukan.', closed: 'Squad sudah ditutup.', already_joined: 'Kamu sudah menjadi anggota squad ini.', full: 'Squad sudah penuh.' };
        await interaction.reply(result.ok ? `✅ Kamu bergabung dengan **${result.row.name}** (${result.row.members.length}/${result.row.capacity}).` : { content: messages[result.reason], ephemeral: true });
      } else {
        const result = leaveSquad(interaction.guildId, interaction.options.getString('id', true), interaction.user.id);
        const message = result.reason === 'not_found' ? 'Squad tidak ditemukan.' : 'Kamu bukan anggota squad ini.';
        await interaction.reply(result.ok ? (result.closed ? `Squad **${result.row.name}** ditutup oleh owner.` : `Kamu keluar dari **${result.row.name}**.`) : { content: message, ephemeral: true });
      }
      return;
    }
    if (interaction.commandName === 'event') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'create') {
        const row = createEvent(interaction.guildId, interaction.user.id, interaction.options.getString('name', true), interaction.options.getString('time', true), interaction.channelId);
        if (!row) { await interaction.reply({ content: 'Waktu harus berupa ISO 8601 dengan zona waktu, misalnya `2027-01-20T18:30:00+07:00`, dan berada di masa depan.', ephemeral: true }); return; }
        scheduleEventReminder(row);
        await interaction.reply({ content: `📅 Event **${row.name}** dibuat untuk <t:${Math.floor(row.eventAt / 1000)}:f>. Pengingat akan dikirim 10 menit sebelumnya.`, allowedMentions: { parse: [] } });
      }
      else { const rows = listEvents(interaction.guildId).slice(-10); await interaction.reply(rows.length ? rows.map(row => `📅 **${row.name}** — ${row.at} (<@${row.userId}>)`).join('\n') : 'Belum ada event.'); }
      return;
    }
    if (interaction.commandName === 'randomteam') {
      const ids = interaction.options.getString('members', true).split(/\s+/).map(value => value.replace(/[<@!>]/g, '')).filter(Boolean); const teams = randomTeams(ids, interaction.options.getInteger('size', true));
      await interaction.reply(teams.map((team, index) => `**Tim ${index + 1}:** ${team.map(id => `<@${id}>`).join(' ')}`).join('\n'));
      return;
    }
    if (interaction.commandName === 'tournament') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'create') {
        const row = createTournament(interaction.guildId, interaction.user.id, interaction.options.getString('name', true), interaction.options.getString('game', true), interaction.options.getString('time', true));
        if (!row) { await interaction.reply({ content: 'Waktu harus ISO 8601 dengan zona waktu dan berada di masa depan; nama serta game tidak boleh kosong.', ephemeral: true }); return; }
        await interaction.reply(`🏆 Turnamen dibuat: **${row.name}** (${row.game})\nID: \`${row.id}\`\nWaktu: ${row.at}`);
      } else if (sub === 'list') {
        const rows = listTournaments(interaction.guildId); await interaction.reply(rows.length ? rows.map(row => `🏆 **${row.name}** — ${row.game} — ID \`${row.id}\` — ${row.participants.length} peserta`).join('\n') : 'Belum ada turnamen.');
      } else {
        const result = registerTournament(interaction.guildId, interaction.options.getString('id', true), interaction.user.id);
        const message = result.ok ? `✅ Kamu terdaftar di **${result.row.name}**.` : result.reason === 'already_registered' ? `Kamu sudah terdaftar di **${result.row.name}**.` : result.reason === 'closed' ? 'Pendaftaran turnamen ini sudah ditutup.' : 'ID turnamen tidak ditemukan.';
        await interaction.reply({ content: message, ephemeral: !result.ok });
      }
      return;
    }
    if (interaction.commandName === 'scrim') {
      const sub = interaction.options.getSubcommand();
      if (sub === 'create') {
        const row = createScrim(interaction.guildId, interaction.user.id, interaction.options.getString('name', true), interaction.options.getString('game', true), interaction.options.getString('time', true), interaction.options.getInteger('capacity') ?? 10);
        if (!row) { await interaction.reply({ content: 'Data scrim tidak valid. Waktu harus ISO 8601 dengan zona waktu dan berada di masa depan; kapasitas 2-100 pemain.', ephemeral: true }); return; }
        const audited = writeAuditSafely(interaction.guildId, 'scrim_created', interaction.user.id, row.id, `${row.game} capacity:${row.capacity}`);
        await interaction.reply({ content: `✅ Scrim **${row.name}** (${row.game}) dibuat pada <t:${Math.floor(row.eventAt / 1000)}:F>. Kapasitas ${row.capacity}. ID: \`${row.id}\`${auditNotice(audited)}`, allowedMentions: { parse: [] } }); return;
      }
      if (sub === 'list') {
        const rows = listScrims(interaction.guildId).slice(0, 20);
        await interaction.reply({ content: rows.length ? rows.map(row => `🎮 **${row.name}** — ${row.game} — <t:${Math.floor(row.eventAt / 1000)}:F> — ${row.participants.length}/${row.capacity} pemain — ID \`${row.id}\``).join('\n') : 'Belum ada scrim mendatang yang terbuka.', allowedMentions: { parse: [] } }); return;
      }
      const id = interaction.options.getString('id', true);
      const result = sub === 'register'
        ? registerScrim(interaction.guildId, id, interaction.user.id)
        : closeScrim(interaction.guildId, id, interaction.user.id, interaction.memberPermissions?.has('ManageEvents') || interaction.memberPermissions?.has('Administrator'));
      const messages = { not_found: 'Scrim tidak ditemukan.', closed: 'Pendaftaran scrim sudah ditutup.', already_registered: 'Kamu sudah terdaftar pada scrim ini.', full: 'Slot pemain scrim sudah penuh.', not_owner: 'Hanya pembuat scrim atau staff Manage Events yang dapat menutupnya.' };
      const content = result.ok
        ? sub === 'register' ? `✅ Kamu terdaftar untuk scrim **${result.row.name}** (${result.row.participants.length}/${result.row.capacity}).` : `✅ Scrim **${result.row.name}** ditutup.`
        : messages[result.reason];
      const audited = result.ok && sub === 'close'
        ? writeAuditSafely(interaction.guildId, 'scrim_closed', interaction.user.id, result.row.id, result.row.name)
        : true;
      await interaction.reply({ content: `${content}${result.ok && sub === 'close' ? auditNotice(audited) : ''}`, ephemeral: !result.ok, allowedMentions: { parse: [] } }); return;
    }
    if (interaction.commandName === 'giveaway') {
      const minutes = interaction.options.getInteger('minutes', true); const prize = interaction.options.getString('prize', true);
      const result = await setupGiveaway({
        postMessage: () => interaction.reply({ content: `🎉 **Giveaway!**\nHadiah: **${prize}**\nReact 🎉 untuk ikut. Berakhir dalam ${minutes} menit.`, fetchReply: true, allowedMentions: { parse: [] } }),
        persist: message => createGiveaway(interaction.guildId, interaction.channelId, message.id, interaction.user.id, prize, Date.now() + minutes * 60_000),
        addReaction: message => message.react('🎉'),
        cancel: cancelGiveaway,
        rollbackMessage: message => message.delete(),
        schedule: scheduleGiveaway,
        recordAudit: writeAudit,
        guildId: interaction.guildId,
        actorId: interaction.user.id,
        logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
      });
      if (!result.ok) {
        const cleanup = result.rolledBack ? 'Pesan giveaway dibersihkan.' : 'Pesan giveaway mungkin masih terlihat; staff perlu menghapusnya.';
        const reason = result.reason === 'persistence_failed' ? 'Penyimpanan giveaway gagal.' : 'Bot tidak dapat menambahkan reaksi 🎉.';
        await interaction.followUp({ content: `${reason} ${cleanup}`, ephemeral: true });
        return;
      }
      return;
    }
    if (['timeout', 'kick', 'ban'].includes(interaction.commandName)) {
      const target = interaction.options.getMember('member');
      if (!canActOnMember(interaction, target)) { await interaction.reply({ content: 'Hierarki role Discord tidak mengizinkan tindakan ini pada target tersebut.', ephemeral: true }); return; }
      if (!target?.moderatable && interaction.commandName === 'timeout') { await interaction.reply({ content: 'Target tidak bisa diberi timeout oleh bot.', ephemeral: true }); return; }
      if (!target?.kickable && interaction.commandName === 'kick') { await interaction.reply({ content: 'Target tidak bisa di-kick oleh bot.', ephemeral: true }); return; }
      if (!target?.bannable && interaction.commandName === 'ban') { await interaction.reply({ content: 'Target tidak bisa di-ban oleh bot.', ephemeral: true }); return; }
      const reason = interaction.options.getString('reason') || `Moderated by ${interaction.user.tag}`;
      if (interaction.commandName === 'timeout') await target.timeout(interaction.options.getInteger('minutes', true) * 60_000, reason);
      if (interaction.commandName === 'kick') await target.kick(reason);
      if (interaction.commandName === 'ban') await target.ban({ reason });
      const audited = writeAuditSafely(interaction.guildId, interaction.commandName, interaction.user.id, target.id, reason);
      await interaction.reply(`✅ ${target.user.tag} berhasil diproses: **${interaction.commandName}**.${auditNotice(audited)}`);
      return;
    }
    if (interaction.commandName === 'warn') {
      const member = interaction.options.getMember('member');
      if (!canActOnMember(interaction, member)) { await interaction.reply({ content: 'Hierarki role Discord tidak mengizinkan peringatan untuk member ini.', ephemeral: true }); return; }
      const reason = interaction.options.getString('reason', true); const warnings = addWarning(interaction.guildId, member.id, interaction.user.id, reason);
      const audited = writeAuditSafely(interaction.guildId, 'warn', interaction.user.id, member.id, reason);
      await interaction.reply(`⚠️ ${member} mendapat peringatan. Total: **${warnings.length}**.${auditNotice(audited)}`);
      return;
    }
    if (interaction.commandName === 'warnings') {
      const member = interaction.options.getMember('member'); const warnings = getWarnings(interaction.guildId, member.id);
      await interaction.reply(warnings.length ? warnings.map((w, i) => `${i + 1}. ${w.reason} — <t:${Math.floor(new Date(w.at).getTime() / 1000)}:R>`).join('\n') : `${member} belum memiliki peringatan.`);
      return;
    }
    if (interaction.commandName === 'auditlog') {
      const rows = auditLog(interaction.guildId).slice(-10).reverse();
      await interaction.reply({ content: rows.length ? rows.map(row => `${row.type} <@${row.subjectId}> by <@${row.actorId}> — ${row.detail}`).join('\n') : 'Audit log masih kosong.', ephemeral: true });
      return;
    }
    if (interaction.commandName === 'poll') {
      const message = await interaction.reply({ content: `📊 **Polling oleh ${interaction.user}**\n${interaction.options.getString('question', true)}\n\n👍 Ya   👎 Tidak`, fetchReply: true });
      await message.react('👍'); await message.react('👎');
      return;
    }
    if (interaction.commandName === 'suggest') {
      await interaction.reply(`💡 **Saran dari ${interaction.user}**\n${interaction.options.getString('idea', true)}`);
      return;
    }
    if (interaction.commandName === 'quote') {
      await interaction.reply(`💬 “${interaction.options.getString('text', true)}” — ${interaction.user}`);
      return;
    }
    if (interaction.commandName === 'birthday') {
      if (interaction.options.getSubcommand() === 'set') { const date = interaction.options.getString('date', true); if (!isValidBirthday(date)) { await interaction.reply({ content: 'Tanggal harus valid dengan format MM-DD; 29 Februari didukung.', ephemeral: true }); return; } setBirthday(interaction.guildId, interaction.user.id, date); await interaction.reply(`🎂 Ulang tahun kamu disimpan: **${date}**.`); }
      else { const rows = Object.entries(birthdays(interaction.guildId)); await interaction.reply(rows.length ? rows.map(([id, date]) => `<@${id}> — ${date}`).join('\n') : 'Belum ada data ulang tahun.'); }
      return;
    }
    if (interaction.commandName === 'report') {
      const row = createReport(interaction.guildId, interaction.user.id, interaction.options.getUser('member', true).id, interaction.options.getString('reason', true)); await interaction.reply({ content: `✅ Laporan #${row.id} diteruskan ke staff.`, ephemeral: true });
      return;
    }
    if (interaction.commandName === 'reports') {
      if (!interaction.memberPermissions?.has('ModerateMembers')) { await interaction.reply({ content: 'Perlu permission Moderate Members.', ephemeral: true }); return; }
      if (interaction.options.getSubcommand() === 'resolve') {
        const result = resolveReport(interaction.guildId, interaction.options.getString('id', true), interaction.user.id, interaction.options.getString('note') || '');
        if (!result.ok) { await interaction.reply({ content: result.reason === 'not_found' ? 'ID laporan tidak ditemukan.' : 'Laporan ini sudah diselesaikan.', ephemeral: true }); return; }
        const audited = writeAuditSafely(interaction.guildId, 'report_resolved', interaction.user.id, result.row.subjectId, `report:${result.row.id}`);
        await interaction.reply({ content: `✅ Laporan #${result.row.id} ditandai selesai.${auditNotice(audited)}`, ephemeral: true }); return;
      }
      const rows = reports(interaction.guildId).filter(row => row.status === 'open').slice(-20);
      await interaction.reply({ content: rows.length ? rows.map(row => `#${row.id}: <@${row.subjectId}> — ${row.reason} (oleh <@${row.reporterId}>)`).join('\n') : 'Tidak ada laporan terbuka.', ephemeral: true, allowedMentions: { parse: [] } });
      return;
    }
    if (interaction.commandName === 'ticket') {
      if (!interaction.guild) { await interaction.reply({ content: 'Ticket hanya bisa dibuat di server.', ephemeral: true }); return; }
      if (interaction.options.getSubcommand() === 'close') {
        if (!interaction.channel?.name.startsWith('ticket-') || !interaction.channel.topic?.startsWith('owner:')) { await interaction.reply({ content: 'Gunakan command ini di channel ticket.', ephemeral: true }); return; }
        const isOwner = interaction.channel.topic === `owner:${interaction.user.id}`;
        if (!isOwner && !interaction.member.permissions.has('ManageChannels')) { await interaction.reply({ content: 'Hanya pembuat ticket atau staff dengan Manage Channels yang dapat menutup ticket ini.', ephemeral: true }); return; }
        if (closingTicketIds.has(interaction.channelId)) { await interaction.reply({ content: 'Ticket ini sedang diproses untuk ditutup.', ephemeral: true }); return; }
        closingTicketIds.add(interaction.channelId);
        await interaction.reply({ content: '🔒 Ticket akan dihapus dalam 5 detik.' });
        const channel = interaction.channel; const guildId = interaction.guildId; const actorId = interaction.user.id;
        setTimeout(async () => {
          const result = await closeTicketChannel({
            channel,
            deleteChannel: target => target.delete('Ticket closed'),
            recordAudit: writeAudit,
            guildId,
            actorId,
            subjectId: interaction.user.id,
            logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
          });
          if (!result.ok) await channel.send('Ticket belum berhasil ditutup karena Discord menolak penghapusan. Coba lagi atau hubungi staff.').catch(() => {});
          closingTicketIds.delete(channel.id);
        }, 5000);
        return;
      }
      if (!interaction.guild.members.me.permissions.has('ManageChannels')) { await interaction.reply({ content: 'Bot membutuhkan permission Manage Channels.', ephemeral: true }); return; }
      const existingTicket = findOpenTicket(interaction.guild, interaction.user.id);
      if (existingTicket) { await interaction.reply({ content: `Kamu sudah punya ticket terbuka: ${existingTicket}`, ephemeral: true }); return; }
      const creationKey = `${interaction.guildId}:${interaction.user.id}`;
      if (creatingTicketOwners.has(creationKey)) { await interaction.reply({ content: 'Ticket kamu sedang dibuat, tunggu sebentar.', ephemeral: true }); return; }
      creatingTicketOwners.add(creationKey);
      try {
        await interaction.deferReply({ ephemeral: true });
        const name = ticketChannelName(interaction.user.username, interaction.options.getString('subject', true));
        const result = await createTicketChannel({
          createChannel: () => interaction.guild.channels.create({ name, type: 0, topic: `owner:${interaction.user.id}`, permissionOverwrites: ticketPermissionOverwrites(interaction.guildId, interaction.user.id, interaction.guild.members.me.id, interaction.guild.roles.cache.values()) }),
          sendOpeningMessage: channel => channel.send({ content: `Halo <@${interaction.user.id}>, staff akan membantu. Gunakan /ticket close setelah selesai.`, allowedMentions: { users: [interaction.user.id] } }),
          rollbackChannel: channel => channel.delete('Ticket setup failed'),
          recordAudit: writeAudit,
          guildId: interaction.guildId,
          actorId: interaction.user.id,
          logError: (event, error) => console.error(event, error?.message ?? 'unknown'),
        });
        if (!result.ok) {
          const detail = result.rolledBack ? 'Kanal ticket dibersihkan otomatis.' : 'Kanal private mungkin masih ada; hubungi staff untuk menghapusnya.';
          await interaction.editReply({ content: `Ticket gagal disiapkan karena bot tidak dapat mengirim pesan pembuka. ${detail}` }); return;
        }
        await interaction.editReply({ content: `✅ Ticket dibuat: ${result.channel}` }); return;
      } finally { creatingTicketOwners.delete(creationKey); }
    }
    if (interaction.commandName === 'remind') {
      const id = interaction.options.getString('id');
      if (id) {
        if (interaction.options.getInteger('minutes') !== null || interaction.options.getString('message')) { await interaction.reply({ content: 'Pilih satu: batalkan dengan `id`, buat dengan `minutes` dan `message`, atau kosongkan semua opsi untuk melihat daftar.', ephemeral: true }); return; }
        const removed = removeReminder(id, interaction.user.id);
        if (removed) { const timer = reminderTimers.get(id); if (timer) clearTimeout(timer); reminderTimers.delete(id); }
        await interaction.reply({ content: removed ? `✅ Pengingat \`${id}\` dibatalkan.` : 'Pengingat tidak ditemukan di daftar kamu.', ephemeral: true }); return;
      }
      const minutes = interaction.options.getInteger('minutes'); const message = interaction.options.getString('message');
      if (minutes === null && !message) {
        const rows = pendingReminders().filter(row => row.userId === interaction.user.id);
        await interaction.reply({ content: rows.length ? rows.map(row => `\`${row.id}\` — <t:${Math.floor(row.dueAt / 1000)}:R> — ${row.message}`).join('\n').slice(0, 1900) : 'Kamu tidak punya pengingat aktif. Untuk membuat: isi `minutes` dan `message`. Untuk membatalkan: isi `id`.', ephemeral: true }); return;
      }
      if (minutes === null || !message?.trim()) { await interaction.reply({ content: 'Untuk membuat pengingat, isi `minutes` dan pesan yang tidak kosong.', ephemeral: true }); return; }
      const reminder = addReminder(interaction.user.id, message.trim(), Date.now() + minutes * 60_000); scheduleReminder(reminder);
      await interaction.reply({ content: `⏰ Pengingat disetel ${minutes} menit dari sekarang. ID: \`${reminder.id}\`. Gunakan /remind tanpa opsi untuk melihat daftar atau isi opsi id untuk membatalkan.`, ephemeral: true });
      return;
    }
    if (interaction.commandName === 'daily' || interaction.commandName === 'work') {
      const type = interaction.commandName;
      const result = claim(interaction.user.id, type, type === 'daily' ? 100 : 50, interaction.guildId);
      if (!result.ok) {
        await interaction.reply({ content: `⏳ Coba lagi dalam ${Math.ceil(result.wait / 3_600_000)} jam.`, ephemeral: true });
        return;
      }
      await interaction.reply(`✅ Kamu mendapat **${result.amount} KUNCI Coin**. Saldo: **${result.coins}**.`);
    }
  } catch (error) {
    console.error('interaction_error', error);
    const response = { content: 'Terjadi kesalahan saat memproses command.', ephemeral: true };
    if (interaction.replied || interaction.deferred) await interaction.followUp(response);
    else await interaction.reply(response);
  }
});

process.on('unhandledRejection', error => console.error('unhandled_rejection', error));
process.on('uncaughtException', error => console.error('uncaught_exception', error));
let shutdownPromise;
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => {
  shutdownPromise ??= (async () => {
    console.log(`KUNCI BOT shutting down (${signal}); flushing feature snapshots.`);
    client.destroy();
    await flushJsonPersistence();
    await closeJsonPersistence();
    await closeDatabase();
    process.exit(0);
  })().catch(error => { console.error('shutdown_error', error.message); process.exit(1); });
});
client.login(token);
