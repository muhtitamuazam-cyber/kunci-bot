import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';
const file = path.resolve('data', 'social.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { const data = JSON.parse(fs.readFileSync(file, 'utf8')); data.birthdays ??= {}; data.birthdayAnnouncements ??= {}; data.reports ??= {}; data.starboardPosts ??= {}; return data; } catch { return { birthdays: {}, birthdayAnnouncements: {}, reports: {}, starboardPosts: {} }; } }
function save(data) { writeJsonFile(file, data); }
export function setBirthday(guildId, userId, date) { const data = load(); data.birthdays[guildId] ??= {}; data.birthdays[guildId][userId] = date; save(data); return date; }
export function isValidBirthday(date) {
  const match = /^(\d{2})-(\d{2})$/.exec(String(date));
  if (!match) return false;
  const month = Number(match[1]); const day = Number(match[2]);
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2000, month, 0).getDate();
}
export function birthdays(guildId) { return load().birthdays[guildId] ?? {}; }
export function birthdayDateParts(date = new Date(), timeZone = 'Asia/Jakarta') {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date).map(part => [part.type, part.value]));
  return { year: parts.year, date: `${parts.month}-${parts.day}` };
}
export function hasBirthdayAnnouncement(guildId, userId, year) { return Boolean(load().birthdayAnnouncements[guildId]?.[userId]?.includes(String(year))); }
export function markBirthdayAnnounced(guildId, userId, year) {
  const data = load(); data.birthdayAnnouncements[guildId] ??= {}; data.birthdayAnnouncements[guildId][userId] ??= [];
  const years = data.birthdayAnnouncements[guildId][userId];
  if (!years.includes(String(year))) years.push(String(year));
  data.birthdayAnnouncements[guildId][userId] = years.slice(-5); save(data);
}
export function createReport(guildId, reporterId, subjectId, reason) { const data = load(); data.reports[guildId] ??= []; let id = String(Date.now()); while (data.reports[guildId].some(report => report.id === id)) id = String(Number(id) + 1); const row = { id, reporterId, subjectId, reason, status: 'open', at: new Date().toISOString() }; data.reports[guildId].push(row); save(data); return row; }
export function reports(guildId) { return load().reports[guildId] ?? []; }
export function resolveReport(guildId, reportId, resolverId, resolution = '') {
  const data = load(); const row = data.reports[guildId]?.find(report => report.id === reportId);
  if (!row) return { ok: false, reason: 'not_found' };
  if (row.status !== 'open') return { ok: false, reason: 'already_resolved', row };
  row.status = 'resolved'; row.resolvedBy = resolverId; row.resolvedAt = new Date().toISOString(); row.resolution = String(resolution).slice(0, 500);
  save(data); return { ok: true, row };
}
export function hasStarboardPost(guildId, messageId) { return load().starboardPosts[guildId]?.includes(messageId) ?? false; }
export function markStarboardPosted(guildId, messageId) {
  const data = load(); data.starboardPosts[guildId] ??= [];
  const posted = data.starboardPosts[guildId];
  if (posted.includes(messageId)) return false;
  posted.push(messageId); data.starboardPosts[guildId] = posted.slice(-2000); save(data); return true;
}
export function clearStarboardPosted(guildId, messageId) {
  const data = load();
  if (!data.starboardPosts[guildId]) return false;
  const posted = data.starboardPosts[guildId]; const next = posted.filter(id => id !== messageId);
  if (next.length === posted.length) return false;
  if (next.length) data.starboardPosts[guildId] = next; else delete data.starboardPosts[guildId];
  save(data); return true;
}
