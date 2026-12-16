import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';

const file = path.resolve('data', 'member-stats.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { invites: {} }; } }
function save(data) { writeJsonFile(file, data); }

export function incrementInviteCount(guildId, inviterId, amount = 1) {
  if (!Number.isInteger(amount) || amount < 1) throw new RangeError('Invite increment must be a positive integer.');
  const data = load(); data.invites[guildId] ??= {};
  data.invites[guildId][inviterId] = (data.invites[guildId][inviterId] ?? 0) + amount;
  save(data); return data.invites[guildId][inviterId];
}

export function inviteCount(guildId, inviterId) { return load().invites[guildId]?.[inviterId] ?? 0; }

export function inviteUseDeltas(previous, current) {
  return [...current.values()].map(invite => ({
    invite,
    uses: Math.max(0, (invite.uses ?? 0) - (previous.get(invite.code) ?? 0)),
  })).filter(entry => entry.uses > 0);
}
