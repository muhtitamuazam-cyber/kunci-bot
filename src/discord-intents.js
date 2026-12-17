import { GatewayIntentBits } from 'discord.js';

export function hasMessageContentIntent(client) {
  return Boolean(client?.options?.intents?.has?.(GatewayIntentBits.MessageContent));
}
