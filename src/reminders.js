import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';
const file = path.resolve('data', 'reminders.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return []; } }
function save(data) { writeJsonFile(file, data); }
export function addReminder(userId, message, dueAt) { const data = load(); const row = { id: `${Date.now()}-${userId}`, userId, message, dueAt }; data.push(row); save(data); return row; }
export function pendingReminders() { return load().filter(row => row.dueAt > Date.now()); }
export function removeReminder(id) { save(load().filter(row => row.id !== id)); }
