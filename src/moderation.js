import fs from 'node:fs';
import path from 'node:path';
import { recordAuditEvent } from './database.js';
const file = path.resolve('data', 'moderation.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } }
export function addWarning(guildId, userId, moderatorId, reason) {
  const data = load(); data[guildId] ??= {}; data[guildId][userId] ??= [];
  data[guildId][userId].push({ moderatorId, reason, at: new Date().toISOString() });
  fs.writeFileSync(file, JSON.stringify(data, null, 2)); return data[guildId][userId];
}
export function getWarnings(guildId, userId) { return load()[guildId]?.[userId] ?? []; }
export function writeAudit(guildId, type, actorId, subjectId, detail = '') {
  const data = load(); data[guildId] ??= {}; data[guildId]._audit ??= [];
  data[guildId]._audit.push({ type, actorId, subjectId, detail, at: new Date().toISOString() });
  data[guildId]._audit = data[guildId]._audit.slice(-500);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  recordAuditEvent({ guildId, type, actorId, subjectId, detail });
}
export function auditLog(guildId) { return load()[guildId]?._audit ?? []; }
