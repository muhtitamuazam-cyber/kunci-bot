import { Routes } from 'discord.js';

export async function registerSlashCommands(rest, { clientId, guildId, commands }) {
  await rest.put(Routes.applicationCommands(clientId), { body: commands });
  if (guildId) await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
  return guildId ? ['global', 'guild'] : ['global'];
}
