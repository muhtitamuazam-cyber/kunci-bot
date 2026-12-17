import fs from 'node:fs';
import path from 'node:path';
import { writeJsonFile } from './json-persistence.js';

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
function save(data) { writeJsonFile(file, data); }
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
  for (const period of ['daily', 'weekly']) {
    const periodKey = missionPeriodKey(period);
    data[key].missions ??= {};
    if (data[key].missions[period]?.date !== periodKey) data[key].missions[period] = { date: periodKey, claimed: false, progress: 0 };
    data[key].missions[period].progress = Math.min(missionGoal(period), (data[key].missions[period].progress ?? 0) + 1);
  }
  save(data); return data[key];
}
export function leaderboard(guildId = 'global', category = 'xp') {
  const field = category === 'coins' ? 'coins' : 'xp';
  return Object.entries(load()).filter(([, row]) => (row.guildId || 'global') === (guildId || 'global')).map(([key, row]) => [row.userId ?? key.slice(key.indexOf(':') + 1), row]).sort((a, b) => (b[1][field] ?? 0) - (a[1][field] ?? 0)).slice(0, 10);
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
  return [{ id: 'xp-scroll', name: 'XP Scroll (+100 XP)', price: 250 }];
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
export function useItem(userId, itemId, guildId = 'global') {
  const redemptions = {
    'xp-scroll': { name: 'XP Scroll', xp: 100, coins: 0 },
    // Previously purchased items remain redeemable after the shop catalog changes.
    'role-color': { name: 'Legacy Role Color Voucher', xp: 200, coins: 0 },
    'lucky-box': { name: 'Legacy Lucky Box (fixed conversion)', xp: 0, coins: 250 },
  };
  const redemption = redemptions[itemId];
  if (!redemption) return { ok: false, reason: 'unsupported' };
  const data = load(); const accountKey = recordKey(guildId, userId); const user = data[accountKey];
  const index = user?.inventory?.findIndex(item => item.id === itemId) ?? -1;
  if (index < 0) return { ok: false, reason: 'not_owned' };
  const [item] = user.inventory.splice(index, 1);
  const oldLevel = user.level ?? Math.floor((user.xp ?? 0) / 100) + 1;
  user.xp = (user.xp ?? 0) + redemption.xp;
  user.level = Math.floor(user.xp / 100) + 1;
  user.coins = (user.coins ?? 0) + redemption.coins;
  save(data);
  return { ok: true, item: redemption.name, sourceItem: item, xp: redemption.xp, coins: redemption.coins, oldLevel, level: user.level, totalXp: user.xp, balance: user.coins };
}
export function achievements(userId, guildId = 'global') {
  const user = account(userId, guildId); const badges = [];
  if ((user.xp ?? 0) >= 100) badges.push('first-level');
  if ((user.xp ?? 0) >= 1000) badges.push('veteran');
  if ((user.coins ?? 0) >= 1000) badges.push('coin-collector');
  return badges;
}
function missionGoal(period) { return period === 'weekly' ? 20 : 3; }
function missionPeriodKey(period, date = new Date()) {
  if (period !== 'weekly') return date.toISOString().slice(0, 10);
  const isoDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  isoDate.setUTCDate(isoDate.getUTCDate() + 4 - (isoDate.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(isoDate.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((isoDate - yearStart) / 86_400_000) + 1) / 7);
  return `${isoDate.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}
export function mission(userId, period = 'daily', guildId = 'global') {
  const data = load(); const accountKey = recordKey(guildId, userId); data[accountKey] ??= { userId, guildId: guildId || 'global', coins: 0, lastDaily: 0, lastWork: 0, xp: 0, level: 1 };
  data[accountKey].missions ??= {};
  const periodKey = missionPeriodKey(period);
  if (data[accountKey].missions[period]?.date !== periodKey) data[accountKey].missions[period] = { date: periodKey, claimed: false, progress: 0 };
  else data[accountKey].missions[period].progress ??= 0;
  save(data);
  return { ...data[accountKey].missions[period], goal: missionGoal(period), task: 'Dapatkan XP dari aktivitas komunitas' };
}
export function claimMission(userId, period = 'daily', guildId = 'global') {
  const current = mission(userId, period, guildId); if (current.claimed) return { ok: false, reason: 'claimed' };
  if (current.progress < current.goal) return { ok: false, reason: 'incomplete', progress: current.progress, goal: current.goal };
  const reward = period === 'weekly' ? { coins: 300, xp: 100 } : { coins: 75, xp: 25 }; const data = load(); const accountKey = recordKey(guildId, userId); data[accountKey].missions[period].claimed = true; data[accountKey].coins = (data[accountKey].coins ?? 0) + reward.coins; data[accountKey].xp = (data[accountKey].xp ?? 0) + reward.xp; data[accountKey].level = Math.floor(data[accountKey].xp / 100) + 1; save(data);
  return { ok: true, coins: data[accountKey].coins, xp: data[accountKey].xp, reward };
}
