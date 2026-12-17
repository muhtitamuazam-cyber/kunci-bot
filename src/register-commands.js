import 'dotenv/config';
import { REST } from 'discord.js';
import { commands } from './commands.js';
import { registerSlashCommands, shouldClearGuildCommands } from './command-registration.js';

const { DISCORD_TOKEN, DISCORD_CLIENT_ID, DISCORD_GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !DISCORD_CLIENT_ID) {
  throw new Error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required.');
}

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
const scopes = await registerSlashCommands(rest, {
  clientId: DISCORD_CLIENT_ID,
  guildId: DISCORD_GUILD_ID,
  commands,
  clearGuildCommands: shouldClearGuildCommands(process.env.NODE_ENV),
});
console.log(`Registered ${scopes.globalCount} global slash commands (${scopes.scopes.join(' and ')}; guild count ${scopes.guildCount ?? 'n/a'}).`);
