import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('data', 'economy.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
function load() {
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; }
  // One-time, lossless migration for the previous user-only key format.
  for (const [legacyId, row] of Object.entries(data)) {
    if (/^\d+$/.test(legacyId)) {
      const migratedKey = recordKey('global', legacyId);
      data[migratedKey] ??= { ...row, userId: legacyId, guildId: 'global' };
      delete data[legacyId];
    }
  }
  return data;
}
function save(data) { fs.writeFileSync(file, JSON.stringify(data, null, 2)); }
function recordKey(guildId, userId) { return `${guildId || 'global'}:${userId}`; }
export function account(userId, guildId = 'global') {
  const data = load();
  const key = recordKey(guildId, userId);
  data[key] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[key].xp ??= 0; data[key].level ??= 1;
  save(data);
  return data[key];
}
export function gainXp(userId, amount = 5, guildId = 'global') {
  const data = load(); const key = recordKey(guildId, userId);
  data[key] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[key].xp = (data[key].xp ?? 0) + amount;
  data[key].level = Math.floor(data[key].xp / 100) + 1;
  save(data); return data[key];
}
export function leaderboard(guildId = 'global') {
  return Object.entries(load()).filter(([, row]) => (row.guildId || 'global') === (guildId || 'global')).sort((a, b) => (b[1].xp ?? 0) - (a[1].xp ?? 0)).slice(0, 10);
}
export function claim(userId, type, amount, guildId = 'global') {
  const data = load();
  const accountKey = recordKey(guildId, userId);
  data[accountKey] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  const now = Date.now();
  const key = type === 'daily' ? 'lastDaily' : 'lastWork';
  const cooldown = type === 'daily' ? 86_400_000 : 3_600_000;
  if (now - data[accountKey][key] < cooldown) return { ok: false, wait: cooldown - (now - data[accountKey][key]) };
  data[accountKey][key] = now; data[accountKey].coins += amount; save(data);
  return { ok: true, coins: data[accountKey].coins, amount };
}
export function transfer(fromId, toId, amount, guildId = 'global') {
  if (!Number.isInteger(amount) || amount < 1 || fromId === toId) return { ok: false, reason: 'invalid' };
  const data = load();
  const fromKey = recordKey(guildId, fromId); const toKey = recordKey(guildId, toId);
  data[fromKey] ??= { userId: fromId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[toKey] ??= { userId: toId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  if (data[fromKey].coins < amount) return { ok: false, reason: 'insufficient', coins: data[fromKey].coins };
  data[fromKey].coins -= amount; data[toKey].coins += amount; save(data);
  return { ok: true, coins: data[fromKey].coins };
}
export function shop() {
  return [{ id: 'role-color', name: 'Role Color Voucher', price: 500 }, { id: 'lucky-box', name: 'Lucky Box', price: 250 }];
}
export function buy(userId, itemId, guildId = 'global') {
  const item = shop().find(entry => entry.id === itemId);
  if (!item) return { ok: false, reason: 'missing' };
  const data = load(); const accountKey = recordKey(guildId, userId); data[accountKey] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  if (data[accountKey].coins < item.price) return { ok: false, reason: 'insufficient', coins: data[accountKey].coins };
  data[accountKey].coins -= item.price; data[accountKey].inventory ??= []; data[accountKey].inventory.push({ ...item, at: new Date().toISOString() });
  save(data); return { ok: true, item, coins: data[accountKey].coins };
}
export function inventory(userId, guildId = 'global') { return account(userId, guildId).inventory ?? []; }
export function achievements(userId, guildId = 'global') {
  const user = account(userId, guildId); const badges = [];
  if ((user.xp ?? 0) >= 100) badges.push('first-level');
  if ((user.xp ?? 0) >= 1000) badges.push('veteran');
  if ((user.coins ?? 0) >= 1000) badges.push('coin-collector');
  return badges;
}
export function mission(userId, period = 'daily', guildId = 'global') {
  const data = load(); const accountKey = recordKey(guildId, userId); data[accountKey] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  const now = new Date(); const periodKey = period === 'weekly' ? `${now.getUTCFullYear()}-W${Math.ceil((now.getUTCDate() + new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).getUTCDay()) / 7)}` : now.toISOString().slice(0, 10); data[accountKey].missions ??= {};
  data[accountKey].missions[period] ??= { date: '', claimed: false };
  if (data[accountKey].missions[period].date !== periodKey) { data[accountKey].missions[period] = { date: periodKey, claimed: false }; save(data); }
  return data[accountKey].missions[period];
}
export function claimMission(userId, period = 'daily', guildId = 'global') {
  const current = mission(userId, period, guildId); if (current.claimed) return { ok: false };
  const reward = period === 'weekly' ? { coins: 300, xp: 100 } : { coins: 75, xp: 25 }; const data = load(); const accountKey = recordKey(guildId, userId); data[accountKey].missions[period].claimed = true; data[accountKey].coins = (data[accountKey].coins ?? 0) + reward.coins; data[accountKey].xp = (data[accountKey].xp ?? 0) + reward.xp; data[accountKey].level = Math.floor(data[accountKey].xp / 100) + 1; save(data);
  return { ok: true, coins: data[accountKey].coins, xp: data[accountKey].xp, reward };
}
