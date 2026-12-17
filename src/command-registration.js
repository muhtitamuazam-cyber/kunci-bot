import { Routes } from 'discord.js';

// Only an explicitly marked development runtime should expose a guild copy.
// Hosted environments may omit NODE_ENV; defaulting those to global-only
// prevents duplicate global/guild commands in Discord autocomplete.
export function shouldClearGuildCommands(nodeEnv) {
  return nodeEnv !== 'development';
}

export async function registerSlashCommands(rest, { clientId, guildId, commands, clearGuildCommands = false }) {
  const globalCommands = await rest.put(Routes.applicationCommands(clientId), { body: commands });
  if (!Array.isArray(globalCommands) || globalCommands.length !== commands.length) {
    throw new Error('Discord global command sync count did not match the submitted command set.');
  }
  let guildCommands = null;
  if (guildId) {
    guildCommands = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: clearGuildCommands ? [] : commands });
    const expectedGuildCount = clearGuildCommands ? 0 : commands.length;
    if (!Array.isArray(guildCommands) || guildCommands.length !== expectedGuildCount) {
      throw new Error('Discord guild command sync count did not match the submitted command set.');
    }
  }
  return {
    scopes: guildId ? ['global', clearGuildCommands ? 'guild-cleared' : 'guild'] : ['global'],
    globalCount: globalCommands.length,
    guildCount: guildCommands?.length ?? null,
  };
}
