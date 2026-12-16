import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { commands } from './commands.js';
import { runMigrations } from './migrations.js';

runMigrations();
// HOKAS exposes the web service publicly on its configured web port.  Keep
// PORT/DASHBOARD_PORT overridable for other providers, but make the default
// safe for a hosted deployment instead of binding only to loopback.
const port = Number(process.env.PORT || process.env.DASHBOARD_PORT || 80);
const host = process.env.DASHBOARD_HOST || '0.0.0.0';
const applicationId = process.env.DISCORD_CLIENT_ID || '1545636382318272552';
const oauth = { clientId: process.env.DISCORD_OAUTH_CLIENT_ID || '', clientSecret: process.env.DISCORD_OAUTH_CLIENT_SECRET || '', redirectUri: process.env.DISCORD_OAUTH_REDIRECT_URI || `http://${host}:${port}/auth/discord/callback`, stateSecret: process.env.DASHBOARD_SESSION_SECRET || '' };
const dashboardGuildId = process.env.DASHBOARD_GUILD_ID || '';
const oauthConfigured = Boolean(oauth.clientId && oauth.clientSecret && oauth.stateSecret);
const sessions = new Map();
const hasKnowledge = fs.existsSync(path.resolve('data', 'knowledge.json'));
function jsonSize(name) { try { return JSON.parse(fs.readFileSync(path.resolve('data', name), 'utf8')); } catch { return {}; } }
function send(res, status, body, type = 'application/json; charset=utf-8', headers = {}) { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...headers }); res.end(type.startsWith('application/json') ? JSON.stringify(body) : body); }
function cookieValue(req, key) { return (req.headers.cookie || '').split(';').map(v => v.trim().split('=')).find(([name]) => name === key)?.[1]; }
function signed(value) { return `${value}.${crypto.createHmac('sha256', oauth.stateSecret).update(value).digest('base64url')}`; }
function validSigned(value) { const [raw, signature] = (value || '').split('.'); if (!raw || !signature || !oauth.stateSecret) return null; const expected = crypto.createHmac('sha256', oauth.stateSecret).update(raw).digest('base64url'); return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? raw : null; }
function session(req) { const id = validSigned(cookieValue(req, 'kunci_session')); const current = id ? sessions.get(id) : null; if (current && current.expiresAt > Date.now()) return current; if (id) sessions.delete(id); return null; }
function status() { return { applicationId, commands: commands.length, model: process.env.OPENROUTER_MODEL || 'openrouter/auto', knowledgeBase: hasKnowledge, oauthConfigured, uptime: process.uptime() }; }
function metrics() { const economy = jsonSize('economy.json'); const moderation = jsonSize('moderation.json'); const gaming = jsonSize('gaming.json'); const social = jsonSize('social.json'); const reminders = jsonSize('reminders.json'); return { accounts: Object.keys(economy).length, guildsWithModeration: Object.keys(moderation).length, guildsWithGaming: Object.keys(gaming.lfg ?? {}).length, guildsWithSocial: Object.keys(social.birthdays ?? {}).length, pendingReminders: Array.isArray(reminders) ? reminders.length : 0 }; }
function page(req) { const user = session(req); return `<!doctype html><meta charset="utf-8"><title>KUNCI BOT Dashboard</title><style>body{font:16px system-ui;max-width:860px;margin:40px auto;padding:0 16px;background:#111;color:#eee}section{padding:18px;margin:12px 0;background:#1d1d1d;border-radius:12px}code{color:#8ee}a{color:#8cf}</style><h1>KUNCI BOT</h1><section><b>Dashboard terintegrasi</b><p>Application ID: <code>${applicationId}</code></p><p>Commands: <code>${commands.length}</code></p><p>AI model: <code>${process.env.OPENROUTER_MODEL || 'openrouter/auto'}</code></p><p>Knowledge base: <code>${hasKnowledge ? 'ready' : 'missing'}</code></p></section><section>${user ? `Login sebagai <b>${user.username}</b>. <a href="/auth/logout">Logout</a>` : oauthConfigured ? '<a href="/auth/discord">Login dengan Discord</a>' : 'OAuth2 belum dikonfigurasi; dashboard tetap lokal dan endpoint privat terkunci.'}</section>`; }
async function discordToken(code) { const response = await fetch('https://discord.com/api/v10/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: oauth.clientId, client_secret: oauth.clientSecret, grant_type: 'authorization_code', code, redirect_uri: oauth.redirectUri }), signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_token_${response.status}`); return response.json(); }
async function discordUser(accessToken) { const response = await fetch('https://discord.com/api/v10/users/@me', { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_user_${response.status}`); return response.json(); }
async function discordGuilds(accessToken) { const response = await fetch('https://discord.com/api/v10/users/@me/guilds', { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_guilds_${response.status}`); return response.json(); }
const server = http.createServer(async (req, res) => { const url = new URL(req.url, `http://${req.headers.host || `${host}:${port}`}`); try {
  if (url.pathname === '/auth/discord') { if (!oauthConfigured) return send(res, 503, { error: 'oauth_not_configured' }); const state = signed(crypto.randomBytes(24).toString('base64url')); const target = new URL('https://discord.com/oauth2/authorize'); target.search = new URLSearchParams({ client_id: oauth.clientId, response_type: 'code', scope: 'identify guilds', redirect_uri: oauth.redirectUri, state }).toString(); return send(res, 302, '', 'text/plain', { Location: target, 'Set-Cookie': `kunci_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/auth/discord; Max-Age=600` }); }
  if (url.pathname === '/auth/discord/callback') { const state = url.searchParams.get('state'); if (!oauthConfigured || !state || state !== cookieValue(req, 'kunci_oauth_state') || !validSigned(state)) return send(res, 400, { error: 'invalid_oauth_state' }); const token = await discordToken(url.searchParams.get('code') || ''); const user = await discordUser(token.access_token); const guilds = await discordGuilds(token.access_token); const guild = dashboardGuildId ? guilds.find(item => item.id === dashboardGuildId) : null; const permissions = guild ? BigInt(guild.permissions || 0) : 0n; if (dashboardGuildId && (!guild || (permissions & 0x8n) === 0n && (permissions & 0x20n) === 0n)) return send(res, 403, { error: 'dashboard_permission_required' }); const id = crypto.randomBytes(32).toString('hex'); sessions.set(id, { username: user.global_name || user.username, userId: user.id, guildId: guild?.id || null, expiresAt: Date.now() + 8 * 60 * 60_000 }); return send(res, 302, '', 'text/plain', { Location: '/', 'Set-Cookie': `kunci_session=${signed(id)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800` }); }
  if (url.pathname === '/auth/logout') { const id = validSigned(cookieValue(req, 'kunci_session')); if (id) sessions.delete(id); return send(res, 302, '', 'text/plain', { Location: '/', 'Set-Cookie': 'kunci_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' }); }
  if (url.pathname === '/api/status') return send(res, 200, status());
  if (url.pathname === '/healthz') return send(res, 200, { ok: true, service: 'kunci-dashboard' });
  if (url.pathname === '/api/commands') return send(res, 200, commands.map(command => ({ name: command.name, description: command.description, defaultMemberPermissions: command.default_member_permissions || null })));
  if (url.pathname === '/api/metrics') { if (oauthConfigured && !session(req)) return send(res, 401, { error: 'authentication_required' }); return send(res, 200, metrics()); }
  if (url.pathname === '/api/me') { const user = session(req); return user ? send(res, 200, { user: { id: user.userId, username: user.username }, expiresAt: user.expiresAt }) : send(res, 401, { error: 'authentication_required' }); }
  return send(res, 200, page(req), 'text/html; charset=utf-8');
} catch (error) { console.error('dashboard_error', error); return send(res, 500, { error: 'dashboard_error' }); } });
server.listen(port, host, () => console.log(`KUNCI dashboard: http://${host}:${port}`));
