import fs from 'node:fs';
import path from 'node:path';
const file = path.resolve('data', 'social.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return { birthdays: {}, reports: {} }; } }
function save(data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
export function setBirthday(guildId, userId, date) { const data = load(); data.birthdays[guildId] ??= {}; data.birthdays[guildId][userId] = date; save(data); return date; }
export function birthdays(guildId) { return load().birthdays[guildId] ?? {}; }
export function createReport(guildId, reporterId, subjectId, reason) { const data = load(); data.reports[guildId] ??= []; const row = { id: `${Date.now()}`, reporterId, subjectId, reason, status: 'open', at: new Date().toISOString() }; data.reports[guildId].push(row); save(data); return row; }
export function reports(guildId) { return load().reports[guildId] ?? []; }
