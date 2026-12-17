const helpGroups = [
  ['Umum', ['help', 'ping']],
  ['AI', ['ask', 'chat', 'translate', 'summarize', 'explain', 'forgetme']],
  ['Member & role', ['serverinfo', 'userinfo', 'profile', 'memberstats', 'serverstats', 'invites', 'autorole', 'verification', 'verify', 'role', 'selfrole', 'rolepanel']],
  ['Leveling', ['rank', 'leaderboard', 'mission', 'achievements', 'levelrole']],
  ['Ekonomi virtual', ['balance', 'daily', 'work', 'shop', 'buy', 'use', 'inventory', 'transfer', 'claim']],
  ['Komunitas & media', ['avatar', 'banner', 'meme', 'gif', 'poll', 'suggest', 'quote', 'birthday', 'remind', 'emoji', 'emojilist', 'randomemoji', 'sticker', 'randomsticker', 'addemoji', 'starboard']],
  ['Gaming & event', ['lfg', 'squad', 'event', 'tournament', 'randomteam', 'giveaway']],
  ['Moderasi & bantuan', ['report', 'reports', 'ticket', 'warn', 'warnings', 'timeout', 'kick', 'ban', 'auditlog']],
];

export function buildHelpMessage(commands) {
  const names = new Set(commands.map(command => command.name));
  const listed = new Set();
  const sections = helpGroups.map(([title, group]) => {
    const available = group.filter(name => names.has(name));
    available.forEach(name => listed.add(name));
    return available.length ? `**${title}**\n${available.map(name => `\`/${name}\``).join(' · ')}` : null;
  }).filter(Boolean);
  const other = [...names].filter(name => !listed.has(name)).sort();
  if (other.length) sections.push(`**Lainnya**\n${other.map(name => `\`/${name}\``).join(' · ')}`);
  return `**KUNCI BOT — daftar command**\n${sections.join('\n')}`;
}
