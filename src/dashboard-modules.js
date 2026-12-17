function positiveNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function rowsForGuild(data, guildId) {
  return Object.entries(data ?? {})
    .filter(([key, row]) => row && (row.guildId === guildId || key.startsWith(`${guildId}:`)))
    .map(([, row]) => row);
}

export function buildDashboardModules({
  guildId,
  guild = null,
  economy = {},
  moderation = {},
  gaming = {},
  social = {},
  memberStats = {},
  config = {},
  ai = {},
  now = Date.now(),
} = {}) {
  if (typeof guildId !== 'string' || !guildId) throw new TypeError('Dashboard modules require a guild ID.');

  const accounts = rowsForGuild(economy, guildId);
  const sortedXp = [...accounts].sort((a, b) => positiveNumber(b.xp) - positiveNumber(a.xp)).slice(0, 10);
  const sortedCoins = [...accounts].sort((a, b) => positiveNumber(b.coins) - positiveNumber(a.coins)).slice(0, 10);
  const badgeCounts = { 'first-level': 0, veteran: 0, 'coin-collector': 0 };
  let membersWithAchievements = 0;
  for (const row of accounts) {
    const xp = positiveNumber(row.xp);
    const coins = positiveNumber(row.coins);
    const earned = [];
    if (xp >= 100) earned.push('first-level');
    if (xp >= 1_000) earned.push('veteran');
    if (coins >= 1_000) earned.push('coin-collector');
    if (earned.length) membersWithAchievements += 1;
    for (const badge of earned) badgeCounts[badge] += 1;
  }
  const guildModeration = moderation[guildId] ?? {};
  const warnings = Object.entries(guildModeration).filter(([key, value]) => key !== '_audit' && /^\d+$/.test(key) && Array.isArray(value));
  const audit = Array.isArray(guildModeration._audit) ? guildModeration._audit : [];
  const reportRows = social.reports?.[guildId] ?? [];
  const inviteCounts = memberStats.invites?.[guildId] ?? {};
  const lfgRows = gaming.lfg?.[guildId] ?? [];
  const squadRows = gaming.squads?.[guildId] ?? [];
  const eventRows = gaming.events?.[guildId] ?? [];
  const tournamentRows = gaming.tournaments?.[guildId] ?? [];
  const scrimRows = gaming.scrims?.[guildId] ?? [];
  const activeGiveaways = Object.values(gaming.giveaways ?? {}).filter(row => row?.guildId === guildId && row.status === 'active');
  const emojiValues = [...(guild?.emojis?.cache?.values?.() ?? [])];
  const stickerValues = [...(guild?.stickers?.cache?.values?.() ?? [])];
  const openReports = reportRows.filter(row => row.status === 'open').length;
  const recentAudit = audit.filter(row => {
    const timestamp = Date.parse(row.at);
    return Number.isFinite(timestamp) && timestamp <= now && now - timestamp < 30 * 86_400_000;
  });
  const top = (rows, field) => rows.map(row => ({ userId: row.userId, value: positiveNumber(row[field]) }));

  return {
    'AI Center': {
      model: ai.model || 'openrouter/free',
      providerConfigured: Boolean(ai.providerConfigured),
      knowledgeBase: Boolean(ai.knowledgeBase),
      usage: ai.usage ?? { requests: 0, succeeded: 0, failed: 0 },
    },
    'Member Management': {
      members: positiveNumber(guild?.memberCount),
      trackedInviters: Object.keys(inviteCounts).length,
      trackedInviteUses: Object.values(inviteCounts).reduce((sum, value) => sum + positiveNumber(value), 0),
      autoRoleConfigured: Boolean(config.autoRoleId),
      verificationRoleConfigured: Boolean(config.verificationRoleId),
      welcomeChannelConfigured: Boolean(config.welcomeChannelId),
      goodbyeChannelConfigured: Boolean(config.goodbyeChannelId),
    },
    Leveling: {
      trackedMembers: accounts.filter(row => positiveNumber(row.xp) > 0).length,
      totalXp: accounts.reduce((sum, row) => sum + positiveNumber(row.xp), 0),
      leaderboard: top(sortedXp, 'xp'),
    },
    Achievements: {
      trackedMembers: accounts.length,
      membersWithAchievements,
      totalUnlocked: Object.values(badgeCounts).reduce((sum, count) => sum + count, 0),
      badgeCounts,
    },
    'Emoji Center': {
      emojiCount: emojiValues.length,
      stickerCount: stickerValues.length,
      emojiNames: emojiValues.slice(0, 30).map(item => item.name),
      stickerNames: stickerValues.slice(0, 30).map(item => item.name),
    },
    Moderation: {
      warnedMembers: warnings.length,
      warningCount: warnings.reduce((sum, [, value]) => sum + value.length, 0),
      openReports,
      auditEvents: audit.length,
      staffActionsLast30Days: recentAudit.length,
    },
    Economy: {
      accounts: accounts.length,
      circulatingCoins: accounts.reduce((sum, row) => sum + positiveNumber(row.coins), 0),
      leaderboard: top(sortedCoins, 'coins'),
    },
    Events: {
      openLfg: lfgRows.filter(row => row.status !== 'closed').length,
      openSquads: squadRows.filter(row => row.status === 'open').length,
      upcomingEvents: eventRows.filter(row => positiveNumber(row.eventAt) > now).length,
      upcomingTournaments: tournamentRows.filter(row => positiveNumber(row.eventAt) > now).length,
      upcomingScrims: scrimRows.filter(row => row.status === 'open' && positiveNumber(row.eventAt) > now).length,
      activeGiveaways: activeGiveaways.length,
    },
    'Staff Management': {
      openReports,
      moderationActionsLast30Days: recentAudit.length,
      activeGiveaways: activeGiveaways.length,
    },
    Analytics: {
      members: positiveNumber(guild?.memberCount),
      trackedAccounts: accounts.length,
      warnings: warnings.reduce((sum, [, value]) => sum + value.length, 0),
      upcomingEvents: eventRows.filter(row => positiveNumber(row.eventAt) > now).length,
      upcomingScrims: scrimRows.filter(row => row.status === 'open' && positiveNumber(row.eventAt) > now).length,
    },
    'Bot Configuration': {
      ...config,
      values: Object.keys(config).length,
    },
  };
}
