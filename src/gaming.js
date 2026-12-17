import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';

const file = path.resolve('data', 'gaming.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { const data = JSON.parse(fs.readFileSync(file, 'utf8')); data.giveaways ??= {}; data.squads ??= {}; data.scrims ??= {}; return data; } catch { return { lfg: {}, events: {}, tournaments: {}, scrims: {}, giveaways: {}, squads: {} }; } }
function save(data) { writeJsonFile(file, data); }
function uniqueTimestampId(rows) { const used = new Set(rows.map(row => String(row.id))); let id = Date.now(); while (used.has(String(id))) id += 1; return String(id); }
function zonedFutureTime(value) { if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(value)) return null; const timestamp = Date.parse(value); return Number.isFinite(timestamp) && timestamp > Date.now() ? timestamp : null; }
export function createLfg(guildId, userId, game, details) { const data = load(); data.lfg[guildId] ??= []; const row = { id: uniqueTimestampId(data.lfg[guildId]), userId, game: String(game).trim().slice(0, 60), details: String(details).trim().slice(0, 500), participants: [], status: 'open', at: new Date().toISOString() }; data.lfg[guildId].push(row); save(data); return row; }
export function listLfg(guildId, { includeClosed = false } = {}) {
  const rows = load().lfg[guildId] ?? [];
  return includeClosed ? rows : rows.filter(row => row.status !== 'closed');
}
export function joinLfg(guildId, lfgId, userId) {
  const data = load(); const row = data.lfg?.[guildId]?.find(item => String(item.id) === String(lfgId));
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status === 'closed') return { ok: false, reason: 'closed', row };
  row.participants ??= [];
  if (row.participants.includes(userId)) return { ok: false, reason: 'already_joined', row };
  row.participants.push(userId); save(data); return { ok: true, row };
}
export function leaveLfg(guildId, lfgId, userId) {
  const data = load(); const row = data.lfg?.[guildId]?.find(item => String(item.id) === String(lfgId));
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status === 'closed') return { ok: false, reason: 'closed', row };
  row.participants ??= [];
  if (!row.participants.includes(userId)) return { ok: false, reason: 'not_joined', row };
  row.participants = row.participants.filter(id => id !== userId); save(data); return { ok: true, row };
}
export function closeLfg(guildId, lfgId, userId) {
  const data = load(); const row = data.lfg?.[guildId]?.find(item => String(item.id) === String(lfgId));
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status === 'closed') return { ok: false, reason: 'closed', row };
  if (row.userId !== userId) return { ok: false, reason: 'not_owner', row };
  row.status = 'closed'; row.closedAt = new Date().toISOString(); save(data); return { ok: true, row };
}
export function createSquad(guildId, ownerId, name, game, capacity = 5) {
  const normalizedName = String(name).trim().replace(/\s+/g, ' ').slice(0, 60);
  const normalizedGame = String(game).trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!normalizedName || !normalizedGame) return { ok: false, reason: 'invalid_input' };
  if (!Number.isInteger(capacity) || capacity < 2 || capacity > 20) return { ok: false, reason: 'invalid_capacity' };
  const data = load(); data.squads[guildId] ??= [];
  const existing = data.squads[guildId].find(row => row.ownerId === ownerId && row.status === 'open');
  if (existing) return { ok: false, reason: 'already_owns', row: existing };
  const row = { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, guildId, ownerId, name: normalizedName, game: normalizedGame, capacity, members: [ownerId], status: 'open', createdAt: new Date().toISOString() };
  data.squads[guildId].push(row); save(data); return { ok: true, row };
}
export function listSquads(guildId, { includeClosed = false } = {}) {
  const squads = load().squads[guildId] ?? [];
  return includeClosed ? squads : squads.filter(row => row.status === 'open');
}
export function joinSquad(guildId, squadId, userId) {
  const data = load(); const row = data.squads?.[guildId]?.find(item => item.id === squadId);
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status !== 'open') return { ok: false, reason: 'closed' };
  if (row.members.includes(userId)) return { ok: false, reason: 'already_joined', row };
  if (row.members.length >= row.capacity) return { ok: false, reason: 'full', row };
  row.members.push(userId); save(data); return { ok: true, row };
}
export function leaveSquad(guildId, squadId, userId) {
  const data = load(); const row = data.squads?.[guildId]?.find(item => item.id === squadId);
  if (!row) return { ok: false, reason: 'not_found' };
  if (!row.members.includes(userId)) return { ok: false, reason: 'not_member', row };
  if (row.ownerId === userId) { row.status = 'closed'; row.closedAt = new Date().toISOString(); row.members = []; }
  else row.members = row.members.filter(id => id !== userId);
  save(data); return { ok: true, row, closed: row.status === 'closed' };
}
export function createEvent(guildId, userId, name, at, channelId) {
  const eventAt = zonedFutureTime(at);
  const normalizedName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, 100) : '';
  if (!eventAt || !normalizedName || !channelId) return null;
  const data = load(); data.events[guildId] ??= [];
  const row = { id: uniqueTimestampId(data.events[guildId]), guildId, userId, name: normalizedName, at: new Date(eventAt).toISOString(), eventAt, channelId, reminderSent: false };
  data.events[guildId].push(row); save(data); return row;
}
export function listEvents(guildId) { return load().events[guildId] ?? []; }
export function pendingEventReminders() { return Object.values(load().events ?? {}).flat().filter(row => row && !row.reminderSent && row.eventAt > Date.now() && row.channelId); }
export function markEventReminderSent(guildId, eventId) {
  const data = load(); const row = data.events?.[guildId]?.find(event => event.id === eventId);
  if (!row || row.reminderSent || row.eventAt <= Date.now()) return null;
  row.reminderSent = true; row.reminderSentAt = new Date().toISOString(); save(data); return row;
}
export function createGiveaway(guildId, channelId, messageId, creatorId, prize, endsAt) {
  const data = load();
  const row = { id: messageId, guildId, channelId, messageId, creatorId, prize, endsAt, status: 'active', winnerId: null, createdAt: new Date().toISOString() };
  data.giveaways[messageId] = row; save(data); return row;
}
export function activeGiveaways() { return Object.values(load().giveaways ?? {}).filter(row => row.status === 'active' || row.status === 'ending'); }
export function prepareGiveawayEnd(messageId, winnerId = null) {
  const data = load(); const row = data.giveaways?.[messageId];
  if (!row || row.status !== 'active') return null;
  row.status = 'ending'; row.winnerId = winnerId; row.endingAt = new Date().toISOString(); save(data); return row;
}
export function finishGiveaway(messageId) {
  const data = load(); const row = data.giveaways?.[messageId];
  if (!row || row.status !== 'ending') return null;
  row.status = 'completed'; row.completedAt = new Date().toISOString(); save(data); return row;
}
export function cancelGiveaway(messageId, reason) {
  const data = load(); const row = data.giveaways?.[messageId];
  if (!row || !['active', 'ending'].includes(row.status)) return null;
  row.status = 'cancelled'; row.cancelReason = String(reason).slice(0, 120); row.cancelledAt = new Date().toISOString(); save(data); return row;
}
export function chooseGiveawayWinner(users, random = Math.random) {
  const participants = [...users].filter(user => !user.bot);
  return participants.length ? participants[Math.floor(random() * participants.length)] : null;
}
export function createTournament(guildId, userId, name, game, at) {
  const eventAt = zonedFutureTime(at);
  const normalizedName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, 100) : '';
  const normalizedGame = typeof game === 'string' ? game.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (!eventAt || !normalizedName || !normalizedGame) return null;
  const data = load(); data.tournaments ??= {}; data.tournaments[guildId] ??= [];
  const row = { id: uniqueTimestampId(data.tournaments[guildId]), guildId, userId, name: normalizedName, game: normalizedGame, at: new Date(eventAt).toISOString(), eventAt, participants: [], createdAt: new Date().toISOString() };
  data.tournaments[guildId].push(row); save(data); return row;
}
export function listTournaments(guildId) { const data = load(); return data.tournaments?.[guildId] ?? []; }
export function registerTournament(guildId, tournamentId, userId) {
  const data = load(); const row = data.tournaments?.[guildId]?.find(item => String(item.id) === String(tournamentId));
  if (!row) return { ok: false, reason: 'not_found' };
  const eventAt = row.eventAt ?? Date.parse(row.at);
  if (!Number.isFinite(eventAt) || eventAt <= Date.now()) return { ok: false, reason: 'closed', row };
  if (row.participants.includes(userId)) return { ok: false, reason: 'already_registered', row };
  row.participants.push(userId); save(data); return { ok: true, row };
}
export function createScrim(guildId, userId, name, game, at, capacity = 10) {
  const eventAt = zonedFutureTime(at);
  const normalizedName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, 100) : '';
  const normalizedGame = typeof game === 'string' ? game.trim().replace(/\s+/g, ' ').slice(0, 60) : '';
  if (!eventAt || !normalizedName || !normalizedGame || !Number.isInteger(capacity) || capacity < 2 || capacity > 100) return null;
  const data = load(); data.scrims ??= {}; data.scrims[guildId] ??= [];
  const row = { id: uniqueTimestampId(data.scrims[guildId]), guildId, userId, name: normalizedName, game: normalizedGame, at: new Date(eventAt).toISOString(), eventAt, capacity, participants: [], status: 'open', createdAt: new Date().toISOString() };
  data.scrims[guildId].push(row); save(data); return row;
}
export function listScrims(guildId, { includeClosed = false } = {}) {
  const rows = load().scrims?.[guildId] ?? [];
  return rows.filter(row => includeClosed || (row.status === 'open' && row.eventAt > Date.now()));
}
export function registerScrim(guildId, scrimId, userId) {
  const data = load(); const row = data.scrims?.[guildId]?.find(item => String(item.id) === String(scrimId));
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status !== 'open' || row.eventAt <= Date.now()) return { ok: false, reason: 'closed', row };
  if (row.participants.includes(userId)) return { ok: false, reason: 'already_registered', row };
  if (row.participants.length >= row.capacity) return { ok: false, reason: 'full', row };
  row.participants.push(userId); save(data); return { ok: true, row };
}
export function closeScrim(guildId, scrimId, userId, canManageEvents = false) {
  const data = load(); const row = data.scrims?.[guildId]?.find(item => String(item.id) === String(scrimId));
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status !== 'open') return { ok: false, reason: 'closed', row };
  if (row.userId !== userId && !canManageEvents) return { ok: false, reason: 'not_owner', row };
  row.status = 'closed'; row.closedAt = new Date().toISOString(); row.closedBy = userId; save(data); return { ok: true, row };
}
export function randomTeams(ids, size = 2, random = Math.random) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('Team size must be a positive integer.');
  if (typeof random !== 'function') throw new TypeError('Random source must be a function.');
  const pool = [...new Set(ids)];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const value = random();
    const candidate = Number.isFinite(value) ? Math.floor(value * (index + 1)) : 0;
    const swapIndex = Math.min(index, Math.max(0, candidate));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }
  const teams = [];
  for (let index = 0; index < pool.length; index += size) teams.push(pool.slice(index, index + size));
  return teams;
}
