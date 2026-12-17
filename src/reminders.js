import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';
const file = path.resolve('data', 'reminders.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } }
function save(data) { writeJsonFile(file, data); }
export function addReminder(userId, message, dueAt) { const data = load(); const used = new Set(data.map(row => row.id)); const timestamp = Date.now(); let id = `${timestamp}-${userId}`; let suffix = 1; while (used.has(id)) id = `${timestamp}-${userId}-${suffix++}`; const row = { id, userId, message, dueAt }; data.push(row); save(data); return row; }
// Keep overdue reminders pending too; the delivery worker retries them after restart.
export function pendingReminders() { return load(); }
export function removeReminder(id, userId) { const data = load(); const row = data.find(item => item.id === id); if (!row || userId && row.userId !== userId) return false; save(data.filter(item => item.id !== id)); return true; }
export function hasReminder(id) { return load().some(row => row.id === id); }
