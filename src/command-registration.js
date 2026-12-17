import { Routes } from 'discord.js';

export async function registerSlashCommands(rest, { clientId, guildId, commands, clearGuildCommands = false }) {
  await rest.put(Routes.applicationCommands(clientId), { body: commands });
  if (guildId) await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: clearGuildCommands ? [] : commands });
  return guildId ? ['global', clearGuildCommands ? 'guild-cleared' : 'guild'] : ['global'];
}
