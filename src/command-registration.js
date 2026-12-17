import { Routes } from 'discord.js';

// Only an explicitly marked development runtime should expose a guild copy.
// Hosted environments may omit NODE_ENV; defaulting those to global-only
// prevents duplicate global/guild commands in Discord autocomplete.
export function shouldClearGuildCommands(nodeEnv) {
  return nodeEnv !== 'development';
}

export async function registerSlashCommands(rest, { clientId, guildId, commands, clearGuildCommands = false }) {
  await rest.put(Routes.applicationCommands(clientId), { body: commands });
  if (guildId) await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: clearGuildCommands ? [] : commands });
  return guildId ? ['global', clearGuildCommands ? 'guild-cleared' : 'guild'] : ['global'];
}
