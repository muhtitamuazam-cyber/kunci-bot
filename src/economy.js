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
  const cooldown = type === 'daily' ? 86_400_000 : 3_600_000;
  if (now - data[userId][key] < cooldown) return { ok: false, wait: cooldown - (now - data[userId][key]) };
  data[userId][key] = now; data[userId].coins += amount; save(data);
  return { ok: true, coins: data[userId].coins, amount };
}
export function transfer(fromId, toId, amount) {
  if (!Number.isInteger(amount) || amount < 1 || fromId === toId) return { ok: false, reason: 'invalid' };
  const data = load();
  data[fromId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[toId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  if (data[fromId].coins < amount) return { ok: false, reason: 'insufficient', coins: data[fromId].coins };
  data[fromId].coins -= amount; data[toId].coins += amount; save(data);
  return { ok: true, coins: data[fromId].coins };
}
export function shop() {
  return [{ id: 'role-color', name: 'Role Color Voucher', price: 500 }, { id: 'lucky-box', name: 'Lucky Box', price: 250 }];
}
export function buy(userId, itemId) {
  const item = shop().find(entry => entry.id === itemId);
  if (!item) return { ok: false, reason: 'missing' };
  const data = load(); data[userId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  if (data[userId].coins < item.price) return { ok: false, reason: 'insufficient', coins: data[userId].coins };
  data[userId].coins -= item.price; data[userId].inventory ??= []; data[userId].inventory.push({ ...item, at: new Date().toISOString() });
  save(data); return { ok: true, item, coins: data[userId].coins };
}
export function inventory(userId) { return account(userId).inventory ?? []; }
export function achievements(userId) {
  const user = account(userId); const badges = [];
  if ((user.xp ?? 0) >= 100) badges.push('first-level');
  if ((user.xp ?? 0) >= 1000) badges.push('veteran');
  if ((user.coins ?? 0) >= 1000) badges.push('coin-collector');
  return badges;
}
export function mission(userId, period = 'daily') {
  const data = load(); data[userId] ??= { coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  const now = new Date(); const key = period === 'weekly' ? `${now.getUTCFullYear()}-W${Math.ceil((now.getUTCDate() + new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).getUTCDay()) / 7)}` : now.toISOString().slice(0, 10); data[userId].missions ??= {};
  data[userId].missions[period] ??= { date: '', claimed: false };
  if (data[userId].missions[period].date !== key) { data[userId].missions[period] = { date: key, claimed: false }; save(data); }
  return data[userId].missions[period];
}
export function claimMission(userId, period = 'daily') {
  const current = mission(userId, period); if (current.claimed) return { ok: false };
  const reward = period === 'weekly' ? { coins: 300, xp: 100 } : { coins: 75, xp: 25 }; const data = load(); data[userId].missions[period].claimed = true; data[userId].coins = (data[userId].coins ?? 0) + reward.coins; data[userId].xp = (data[userId].xp ?? 0) + reward.xp; data[userId].level = Math.floor(data[userId].xp / 100) + 1; save(data);
  return { ok: true, coins: data[userId].coins, xp: data[userId].xp, reward };
}
