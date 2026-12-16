import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('data', 'gaming.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { lfg: {}, events: {}, tournaments: {} }; } }
function save(data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
export function createLfg(guildId, userId, game, details) { const data = load(); data.lfg[guildId] ??= []; const row = { id: `${Date.now()}`, userId, game, details, at: new Date().toISOString() }; data.lfg[guildId].push(row); save(data); return row; }
export function listLfg(guildId) { return load().lfg[guildId] ?? []; }
export function createEvent(guildId, userId, name, at) { const data = load(); data.events[guildId] ??= []; const row = { id: `${Date.now()}`, userId, name, at }; data.events[guildId].push(row); save(data); return row; }
export function listEvents(guildId) { return load().events[guildId] ?? []; }
export function createTournament(guildId, userId, name, game, at) { const data = load(); data.tournaments ??= {}; data.tournaments[guildId] ??= []; const row = { id: `${Date.now()}`, userId, name, game, at, participants: [], createdAt: new Date().toISOString() }; data.tournaments[guildId].push(row); save(data); return row; }
export function listTournaments(guildId) { const data = load(); return data.tournaments?.[guildId] ?? []; }
export function registerTournament(guildId, tournamentId, userId) { const data = load(); const row = data.tournaments?.[guildId]?.find(item => item.id === tournamentId); if (!row) return { ok: false, reason: 'not_found' }; if (!row.participants.includes(userId)) row.participants.push(userId); save(data); return { ok: true, row }; }
export function randomTeams(ids, size = 2) { const pool = [...new Set(ids)].sort(() => Math.random() - 0.5); const teams = []; for (let i = 0; i < pool.length; i += size) teams.push(pool.slice(i, i + size)); return teams; }
