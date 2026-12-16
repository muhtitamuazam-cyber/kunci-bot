import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('data', 'economy.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } }
function save(data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
export function account(userId) {
  const data = load();
  data[userId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[userId].xp ??= 0; data[userId].level ??= 1;
  save(data);
  return data[userId];
}
export function gainXp(userId, amount = 5) {
  const data = load(); data[userId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[userId].xp = (data[userId].xp ?? 0) + amount;
  data[userId].level = Math.floor(data[userId].xp / 100) + 1;
  save(data); return data[userId];
}
export function leaderboard() {
  return Object.entries(load()).sort((a, b) => (b[1].xp ?? 0) - (a[1].xp ?? 0)).slice(0, 10);
}
export function claim(userId, type, amount) {
  const data = load();
  data[userId] ??= { coins: 0, lastDaily: 0, lastWork: 0 };
  const now = Date.now();
  const key = type === 'daily' ? 'lastDaily' : 'lastWork';
  if (now - data[userId][key] < 86_400_000) return { ok: false, wait: 86_400_000 - (now - data[userId][key]) };
  data[userId][key] = now; data[userId].coins += amount; save(data);
  return { ok: true, coins: data[userId].coins, amount };
}
