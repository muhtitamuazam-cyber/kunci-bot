import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';
const file = path.resolve('data', 'server-config.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } }
function save(data) { writeJsonFile(file, data); }
export function setAutoRole(guildId, roleId) { const data = load(); data[guildId] ??= {}; data[guildId].autoRoleId = roleId; save(data); }
export function getAutoRole(guildId) { return load()[guildId]?.autoRoleId ?? null; }
export function clearAutoRole(guildId) { const data = load(); if (data[guildId]) delete data[guildId].autoRoleId; save(data); }
export function setVerificationRole(guildId, roleId) { const data = load(); data[guildId] ??= {}; data[guildId].verificationRoleId = roleId; save(data); }
export function getVerificationRole(guildId) { return load()[guildId]?.verificationRoleId ?? null; }
export function clearVerificationRole(guildId) { const data = load(); if (data[guildId]) delete data[guildId].verificationRoleId; save(data); }
export function setStarboardChannel(guildId, channelId) { const data = load(); data[guildId] ??= {}; data[guildId].starboardChannelId = channelId; save(data); }
export function getStarboardChannel(guildId) { return load()[guildId]?.starboardChannelId ?? null; }
export function clearStarboardChannel(guildId) { const data = load(); if (data[guildId]) delete data[guildId].starboardChannelId; save(data); }
export function setWelcomeChannel(guildId, channelId) { const data = load(); data[guildId] ??= {}; data[guildId].welcomeChannelId = channelId; save(data); }
export function getWelcomeChannel(guildId) { return load()[guildId]?.welcomeChannelId ?? null; }
export function setGoodbyeChannel(guildId, channelId) { const data = load(); data[guildId] ??= {}; data[guildId].goodbyeChannelId = channelId; save(data); }
export function getGoodbyeChannel(guildId) { return load()[guildId]?.goodbyeChannelId ?? null; }
export function getZepetoFeed(guildId) { return load()[guildId]?.zepetoFeed ?? null; }
export function setZepetoFeed(guildId, feed) { const data = load(); data[guildId] ??= {}; data[guildId].zepetoFeed = { channelId: feed.channelId, seenIds: [...new Set(feed.seenIds ?? [])].slice(-200), enabledAt: feed.enabledAt ?? new Date().toISOString() }; save(data); }
export function updateZepetoFeedSeen(guildId, seenIds) { const feed = getZepetoFeed(guildId); if (feed) setZepetoFeed(guildId, { ...feed, seenIds }); }
export function clearZepetoFeed(guildId) { const data = load(); data[guildId] ??= {}; data[guildId].zepetoFeed = { disabled: true }; save(data); }
export function getLevelRewards(guildId) {
  return Object.entries(load()[guildId]?.levelRewards ?? {})
    .map(([level, roleId]) => ({ level: Number(level), roleId }))
    .filter(row => Number.isInteger(row.level) && row.level >= 1 && /^\d{17,20}$/.test(row.roleId))
    .sort((a, b) => a.level - b.level);
}
export function setLevelReward(guildId, level, roleId) {
  if (!Number.isInteger(level) || level < 1 || level > 1000) throw new RangeError('Level must be from 1 to 1000.');
  if (typeof roleId !== 'string' || !/^\d{17,20}$/.test(roleId)) throw new TypeError('Invalid Discord role ID.');
  const data = load(); data[guildId] ??= {}; data[guildId].levelRewards ??= {};
  data[guildId].levelRewards[String(level)] = roleId; save(data);
}
export function clearLevelReward(guildId, level) {
  if (!Number.isInteger(level) || level < 1 || level > 1000) throw new RangeError('Level must be from 1 to 1000.');
  const data = load(); if (data[guildId]?.levelRewards) delete data[guildId].levelRewards[String(level)]; save(data);
}
