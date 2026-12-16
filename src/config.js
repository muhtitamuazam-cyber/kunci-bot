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
