import 'dotenv/config';
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { commands } from './commands.js';
import { getAiUsageMetrics } from './ai-usage.js';
import { getDatabaseStatus } from './database.js';
import { getJsonPersistenceStatus } from './json-persistence.js';
import { getCommandRegistrationState } from './command-registration-state.js';
import { channelWritableByBot, dashboardConfigurationOptions, roleAssignableByBot } from './discord-config-validation.js';
import { dashboardModerationAuthorization, validateDashboardModerationBody } from './moderation-dashboard.js';
import { dashboardRoleChangeAuthorization, validateDashboardRoleBody } from './dashboard-role-management.js';
import { fetchCurrentDashboardStaffMember } from './dashboard-auth.js';
import { buildDashboardModules } from './dashboard-modules.js';
import { recordAuditSafely } from './audit-safety.js';
import { createSlidingWindowRateLimiter } from './rate-limiter.js';
import { runAiProviderTest } from './dashboard-ai-client.js';
import { fetchZepetoArticles } from './zepeto-feed.js';
import { hasMessageContentIntent } from './discord-intents.js';
// HOKAS exposes the web service publicly on its configured web port.  Keep
// PORT/DASHBOARD_PORT overridable for other providers, but make the default
// safe for a hosted deployment instead of binding only to loopback.
const port = Number(process.env.PORT || process.env.DASHBOARD_PORT || 80);
const host = process.env.DASHBOARD_HOST || '0.0.0.0';
const applicationId = process.env.DISCORD_CLIENT_ID || '1545636382318272552';
function currentBuildSha() {
  try { return execFileSync('git', ['rev-parse', '--short=7', 'HEAD'], { cwd: process.cwd(), stdio: ['ignore', 'pipe', 'ignore'], timeout: 1500, windowsHide: true }).toString().trim(); }
  catch { return process.env.BUILD_SHA || process.env.GITHUB_SHA || 'unknown'; }
}
const oauth = { clientId: process.env.DISCORD_OAUTH_CLIENT_ID || '', clientSecret: process.env.DISCORD_OAUTH_CLIENT_SECRET || '', redirectUri: process.env.DISCORD_OAUTH_REDIRECT_URI || `http://${host}:${port}/auth/discord/callback`, stateSecret: process.env.DASHBOARD_SESSION_SECRET || '' };
const dashboardGuildId = process.env.DASHBOARD_GUILD_ID || '';
function expectedRequestOrigin(req) {
  const configured = process.env.DISCORD_OAUTH_REDIRECT_URI;
  if (configured) return new URL(configured).origin;
  const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const forwardedProto = String(req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http')).split(',')[0].trim();
  return `${forwardedProto}://${forwardedHost}`;
}
const oauthConfigured = Boolean(oauth.clientId && oauth.clientSecret && oauth.stateSecret && dashboardGuildId && oauth.redirectUri.startsWith('https://'));
const sessions = new Map();
let discordClient = null;
export function setDashboardClient(client) { discordClient = client; }
const requestWindows = new Map();
const requestLimit = 120;
const providerTestLimiter = createSlidingWindowRateLimiter({ limit: 1, windowMs: 5 * 60_000, maxKeys: 5_000 });
const hasKnowledge = fs.existsSync(path.resolve('data', 'knowledge.json'));
const policyPages = {
  '/terms-of-service': new URL('../public/terms-of-service.html', import.meta.url),
  '/privacy-policy': new URL('../public/privacy-policy.html', import.meta.url),
};
const dashboardSections = [
  ['AI Center', 'AI configuration, model, knowledge base, and privacy-aware memory.'],
  ['Member Management', 'Member statistics, welcome, roles, verification, and invite tracking.'],
  ['Leveling', 'XP, ranks, missions, and voice activity.'],
  ['Achievements', 'Server-wide badge counts derived from XP and KUNCI Coin progress.'],
  ['Emoji Center', 'Server emoji and sticker inventory with Discord permission checks.'],
  ['Moderation', 'Warnings, reports, audit events, anti-spam, anti-raid, and safety signals.'],
  ['Economy', 'Virtual KUNCI Coin balances, shop, inventory, and transfers.'],
  ['Events', 'LFG, tournaments, scrims, giveaways, and event reminders.'],
  ['Staff Management', 'Permission-aware staff tools, tickets, and moderator activity.'],
  ['Analytics', 'Operational metrics from the shared JSON persistence layer.'],
  ['Bot Configuration', 'Runtime, command registration, and server settings.'],
];
function jsonSize(name) { try { return JSON.parse(fs.readFileSync(path.resolve('data', name), 'utf8')); } catch { return {}; } }
function send(res, status, body, type = 'application/json; charset=utf-8', headers = {}) { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', ...headers }); res.end(type.startsWith('application/json') ? JSON.stringify(body) : body); }
function cookieValue(req, key) { return (req.headers.cookie || '').split(';').map(v => v.trim().split('=')).find(([name]) => name === key)?.[1]; }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character])); }
function signed(value) { return `${value}.${crypto.createHmac('sha256', oauth.stateSecret).update(value).digest('base64url')}`; }
function validSigned(value) { const [raw, signature] = (value || '').split('.'); if (!raw || !signature || !oauth.stateSecret) return null; const expected = crypto.createHmac('sha256', oauth.stateSecret).update(raw).digest('base64url'); return signature.length === expected.length && crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) ? raw : null; }
function session(req) { const id = validSigned(cookieValue(req, 'kunci_session')); const current = id ? sessions.get(id) : null; if (current && current.expiresAt > Date.now()) return current; if (id) sessions.delete(id); return null; }
async function dashboardAccess(req, res) {
  const user = session(req);
  if (!user) { send(res, 401, { error: 'authentication_required' }); return null; }
  if (!dashboardGuildId || user.guildId !== dashboardGuildId) { send(res, 403, { error: 'guild_permission_required' }); return null; }
  if (!discordClient?.isReady()) { send(res, 503, { error: 'bot_not_ready' }); return null; }
  const guild = discordClient.guilds.cache.get(dashboardGuildId);
  if (!guild) { send(res, 503, { error: 'bot_not_in_dashboard_guild' }); return null; }
  const actor = await fetchCurrentDashboardStaffMember(guild, user.userId);
  if (!actor) { send(res, 403, { error: 'dashboard_permission_required' }); return null; }
  return { user, guild, actor };
}
function status() { const feedGuilds = Object.values(jsonSize('server-config.json')).filter(config => config?.zepetoFeed?.channelId && !config.zepetoFeed.disabled).length; return { applicationId, buildSha: currentBuildSha(), commands: commands.length, commandRegistration: getCommandRegistrationState(), model: process.env.OPENROUTER_MODEL || 'openrouter/free', botReady: Boolean(discordClient?.isReady()), guilds: discordClient?.guilds.cache.size ?? 0, zepetoFeedGuilds: feedGuilds, intents: { messageContent: hasMessageContentIntent(discordClient) }, aiUsage: getAiUsageMetrics(), knowledgeBase: hasKnowledge, database: getDatabaseStatus(), jsonPersistence: getJsonPersistenceStatus(), oauthConfigured, providers: { openrouter: Boolean(process.env.OPENROUTER_API_KEY), tenor: Boolean(process.env.TENOR_API_KEY) }, uptime: process.uptime() }; }
function metrics() { const economy = jsonSize('economy.json'); const moderation = jsonSize('moderation.json'); const gaming = jsonSize('gaming.json'); const social = jsonSize('social.json'); const reminders = jsonSize('reminders.json'); return { accounts: Object.keys(economy).length, guildsWithModeration: Object.keys(moderation).length, guildsWithGaming: Object.keys(gaming.lfg ?? {}).length, guildsWithSocial: Object.keys(social.birthdays ?? {}).length, pendingReminders: Array.isArray(reminders) ? reminders.length : 0 }; }
function page(req) {
  const user = session(req);
  const cards = dashboardSections.map(([name, description]) => `<article><h2>${escapeHtml(name)}</h2><p>${escapeHtml(description)}</p><a href="/api/dashboard">Lihat status modul</a></article>`).join('');
  const adminPanel = user ? `<section><h2>Overview runtime</h2><pre id="runtime-status">Memuat status...</pre></section><section><h2>Ringkasan modul server</h2><div id="module-list" aria-live="polite">Memuat modul...</div></section><section><h2>AI Center — Uji provider</h2><p>Mengirim prompt uji tetap ke model aktif. Tidak memakai memory percakapan.</p><form id="ai-provider-test"><button type="submit">Uji koneksi AI</button><output id="ai-provider-result" aria-live="polite"></output></form></section><section><h2>Staff console</h2><p>Ringkasan laporan, aktivitas moderasi, event, squad, turnamen, dan scrim guild.</p><pre id="staff-status">Memuat ringkasan...</pre><h3>Laporan member</h3><div id="report-list" aria-live="polite">Memuat laporan...</div><h3>Tindakan moderasi</h3><p>Setiap tindakan memeriksa izin staff, izin bot, dan hierarchy role Discord. Semua tindakan dicatat di audit log.</p><form id="moderation-action"><label for="moderation-type">Tindakan</label><select id="moderation-type" name="action"><option value="timeout">Timeout</option><option value="kick">Kick</option><option value="ban">Ban</option></select><label for="moderation-user">User ID</label><input id="moderation-user" name="userId" inputmode="numeric" pattern="[0-9]{17,20}" maxlength="20" required><label for="moderation-reason">Alasan</label><input id="moderation-reason" name="reason" maxlength="500" required><label for="moderation-minutes">Durasi timeout (menit; 1–40320)</label><input id="moderation-minutes" name="minutes" type="number" min="1" max="40320" value="10"><button type="submit">Jalankan tindakan</button><output id="moderation-result" aria-live="polite"></output></form></section><section><h2>Role Management</h2><p>Staff yang punya Manage Roles dapat mengatur role yang berada di bawah hierarchy mereka dan bot.</p><form id="dashboard-role-action"><label for="dashboard-role-action-type">Tindakan</label><select id="dashboard-role-action-type" name="action"><option value="add">Tambahkan role</option><option value="remove">Lepas role</option></select><label for="dashboard-role-user">Member ID</label><input id="dashboard-role-user" name="userId" inputmode="numeric" pattern="[0-9]{17,20}" maxlength="20" required><label for="dashboard-role-id">Role</label><select id="dashboard-role-id" name="roleId"><option value="">Memuat role...</option></select><button type="submit" disabled>Ubah role</button><output id="dashboard-role-result" aria-live="polite"></output></form></section><section><h2>Konfigurasi server</h2><p>Pilih role/kanal dari server. Pilihan kosong menonaktifkan konfigurasi terkait.</p><form id="server-config"><label for="autoRoleId">Auto-role</label><select id="autoRoleId" name="autoRoleId"><option value="">Memuat role…</option></select><label for="verificationRoleId">Verification role</label><select id="verificationRoleId" name="verificationRoleId"><option value="">Memuat role…</option></select><label for="starboardChannelId">Starboard channel</label><select id="starboardChannelId" name="starboardChannelId"><option value="">Memuat kanal…</option></select><label for="welcomeChannelId">Welcome channel</label><select id="welcomeChannelId" name="welcomeChannelId"><option value="">Memuat kanal…</option></select><label for="goodbyeChannelId">Goodbye channel</label><select id="goodbyeChannelId" name="goodbyeChannelId"><option value="">Memuat kanal…</option></select><label for="zepetoFeedChannelId">Feed pengumuman ZEPETO</label><select id="zepetoFeedChannelId" name="zepetoFeedChannelId"><option value="">Memuat kanal…</option></select><button type="submit" disabled>Simpan konfigurasi</button><output id="config-result" aria-live="polite"></output></form></section>` : '';
  const dashboardScript = user ? `<script>
    const statusBox=document.getElementById('runtime-status');
    const moduleList=document.getElementById('module-list');
    const staffBox=document.getElementById('staff-status');
    const form=document.getElementById('server-config');
    const resultBox=document.getElementById('config-result');
    const reportList=document.getElementById('report-list');
    const moderationForm=document.getElementById('moderation-action');
    const moderationResult=document.getElementById('moderation-result');
    const roleForm=document.getElementById('dashboard-role-action');
    const roleResult=document.getElementById('dashboard-role-result');
    const aiTestForm=document.getElementById('ai-provider-test');
    const aiTestResult=document.getElementById('ai-provider-result');
    const runAiProviderTest=${runAiProviderTest.toString()};
    const moderationType=document.getElementById('moderation-type');
    const moderationMinutes=document.getElementById('moderation-minutes');
    moderationType.addEventListener('change',()=>{moderationMinutes.disabled=moderationType.value!=='timeout';});
    async function loadDashboard(){
      const [dashboard,config,staff,options]=await Promise.all([fetch('/api/dashboard'),fetch('/api/config'),fetch('/api/staff'),fetch('/api/config/options')]);
      if(!dashboard.ok||!config.ok||!staff.ok)throw new Error('Sesi dashboard tidak berlaku atau izin guild tidak tersedia.');
      if(!options.ok){form.querySelector('button[type="submit"]').disabled=true;roleForm.querySelector('button[type="submit"]').disabled=true;resultBox.textContent='Daftar role/kanal tidak dapat dimuat. Muat ulang halaman sebelum mengubah konfigurasi.';throw new Error('Opsi role dan kanal belum tersedia.');}
      const dashboardData=await dashboard.json();
      statusBox.textContent=JSON.stringify({status:dashboardData.status,metrics:dashboardData.metrics},null,2);
      moduleList.replaceChildren();
      for(const [name,details] of Object.entries(dashboardData.modules||{})){
        const section=document.createElement('section');
        const heading=document.createElement('h3');heading.textContent=name;
        const stats=document.createElement('dl');stats.className='module-stats';
        for(const [key,value] of Object.entries(details)){
          const label=document.createElement('dt');label.textContent=key.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/^./,letter=>letter.toUpperCase());
          const detail=document.createElement('dd');
          detail.textContent=typeof value==='boolean'?(value?'Aktif':'Belum diatur'):Array.isArray(value)?value.map(item=>item&&typeof item==='object'?Object.values(item).join(' — '):String(item)).join(', ')||'—':value&&typeof value==='object'?JSON.stringify(value):String(value??'—');
          stats.append(label,detail);
        }
        section.append(heading,stats);moduleList.append(section);
      }
      const staffData=await staff.json();
      staffBox.textContent=JSON.stringify(staffData,null,2);
      reportList.replaceChildren();
      if(!staffData.reports.recent.length){reportList.textContent='Belum ada laporan.';}
      for(const report of staffData.reports.recent){
        const card=document.createElement('article');
        const summary=document.createElement('p');
        summary.textContent='#'+report.id+' · '+report.status+' · pelapor '+report.reporterId+' · target '+report.subjectId+' · '+report.reason;
        card.append(summary);
        if(report.status==='open'){
          const form=document.createElement('form');
          const label=document.createElement('label');label.textContent='Catatan penyelesaian';
          const input=document.createElement('input');input.maxLength=500;input.name='resolution';input.setAttribute('aria-label','Catatan penyelesaian laporan '+report.id);
          const button=document.createElement('button');button.type='submit';button.textContent='Tandai selesai';
          const output=document.createElement('output');output.setAttribute('aria-live','polite');
          form.append(label,input,button,output);
          form.addEventListener('submit',async event=>{
            event.preventDefault();button.disabled=true;output.textContent='Menyimpan...';
            try{
              const response=await fetch('/api/staff/reports/resolve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reportId:report.id,resolution:input.value.trim()})});
              const body=await response.json();if(!response.ok)throw new Error(body.error||'Gagal memperbarui laporan.');
              output.textContent=body.audited?'Laporan selesai dan tercatat di audit log.':'Laporan selesai, tetapi pencatatan audit gagal.';await loadDashboard();
            }catch(error){output.textContent=error.message;button.disabled=false;}
          });
          card.append(form);
        }
        reportList.append(card);
      }
      const values=await config.json();
      const choices=await options.json();
      if(!Array.isArray(choices.roles)||!Array.isArray(choices.channels)||[...choices.roles,...choices.channels].some(item=>!item||typeof item.id!=='string'||typeof item.name!=='string')){
        form.querySelector('button[type="submit"]').disabled=true;roleForm.querySelector('button[type="submit"]').disabled=true;resultBox.textContent='Data role/kanal tidak valid. Muat ulang halaman sebelum mengubah konfigurasi.';throw new Error('Respons opsi konfigurasi tidak valid.');
      }
      for(const key of ['autoRoleId','verificationRoleId','starboardChannelId','welcomeChannelId','goodbyeChannelId','zepetoFeedChannelId']){
        const select=form.elements[key];const items=key.endsWith('RoleId')?choices.roles:choices.channels;
        select.replaceChildren(new Option('Tidak digunakan',''));
        for(const item of items){const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' ('+item.id+')';select.add(option);}
        if(values[key]&&!items.some(item=>item.id===values[key])){const option=document.createElement('option');option.value=values[key];option.textContent='Konfigurasi lama dipertahankan ('+values[key]+')';select.add(option);}
        select.value=values[key]||'';
      }
      const roleSelect=roleForm.elements.roleId;roleSelect.replaceChildren(new Option('Pilih role',''));
      for(const item of choices.roles){const option=document.createElement('option');option.value=item.id;option.textContent=item.name+' ('+item.id+')';roleSelect.add(option);}
      form.querySelector('button[type="submit"]').disabled=false;
      roleForm.querySelector('button[type="submit"]').disabled=false;
      resultBox.textContent='';
    }
    form.addEventListener('submit',async event=>{
      event.preventDefault(); resultBox.textContent='Menyimpan...';
      try {
        const values=Object.fromEntries(['autoRoleId','verificationRoleId','starboardChannelId','welcomeChannelId','goodbyeChannelId','zepetoFeedChannelId'].map(key=>[key,form.elements[key].value.trim()||null]));
        const response=await fetch('/api/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
        const body=await response.json(); if(!response.ok)throw new Error(body.error||'Gagal menyimpan konfigurasi.');
        resultBox.textContent=body.audited?'Konfigurasi tersimpan dan tercatat di audit log.':'Konfigurasi tersimpan, tetapi pencatatan audit gagal.'; await loadDashboard();
      } catch(error) { resultBox.textContent=error.message; }
    });
    roleForm.addEventListener('submit',async event=>{
      event.preventDefault();const button=roleForm.querySelector('button[type="submit"]');button.disabled=true;roleResult.textContent='Memproses...';
      try{
        const body={action:roleForm.elements['action'].value,userId:roleForm.elements.userId.value.trim(),roleId:roleForm.elements.roleId.value};
        const response=await fetch('/api/staff/roles',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Role tidak berhasil diubah.');
        roleResult.textContent=!result.changed?'Role sudah dalam keadaan tersebut.':result.audited?'Role berhasil diubah dan tercatat di audit log.':'Role berhasil diubah, tetapi audit log gagal tersimpan.';await loadDashboard();
      }catch(error){roleResult.textContent=error.message;button.disabled=false;}
    });
    moderationForm.addEventListener('submit',async event=>{
      event.preventDefault();moderationResult.textContent='Memproses...';
      const body={action:moderationType.value,userId:moderationForm.elements.userId.value.trim(),reason:moderationForm.elements.reason.value.trim()};
      if(body.action==='timeout')body.minutes=Number(moderationMinutes.value);
      try{
        const response=await fetch('/api/staff/moderation',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
        const result=await response.json();if(!response.ok)throw new Error(result.error||'Tindakan gagal.');
        moderationResult.textContent=result.audited?'Tindakan berhasil dan tercatat di audit log.':'Tindakan berhasil, tetapi pencatatan audit gagal.';moderationForm.reset();moderationMinutes.disabled=moderationType.value!=='timeout';await loadDashboard();
      }catch(error){moderationResult.textContent=error.message;}
    });
    aiTestForm.addEventListener('submit',event=>runAiProviderTest(event,{form:aiTestForm,result:aiTestResult,refresh:loadDashboard}));
    loadDashboard().catch(error=>{statusBox.textContent=error.message;moduleList.textContent=error.message;});
  </script>` : '';
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KUNCI BOT Dashboard</title><style>body{font:16px system-ui;max-width:1100px;margin:32px auto;padding:0 16px;background:#101218;color:#eee}header,section,article{padding:18px;margin:12px 0;background:#1d2029;border-radius:12px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px}article{margin:0}h1,h2{margin-top:0}code{color:#8ee}a{color:#8cf}form{display:grid;gap:10px;max-width:560px}input,select,button{font:inherit;padding:10px;border-radius:6px}pre{white-space:pre-wrap;overflow-wrap:anywhere}.module-stats{display:grid;grid-template-columns:minmax(130px,1fr) minmax(0,2fr);gap:8px 14px;margin:0}.module-stats dt{color:#aab4c8}.module-stats dd{margin:0;overflow-wrap:anywhere}</style></head><body><header><h1>KUNCI BOT</h1><p>Dashboard terintegrasi +KUNCI+ OFFICIAL</p><p>Application ID: <code>${escapeHtml(applicationId)}</code> · Commands: <code>${commands.length}</code> · AI: <code>${escapeHtml(process.env.OPENROUTER_MODEL || 'openrouter/free')}</code> · Knowledge base: <code>${hasKnowledge ? 'ready' : 'missing'}</code></p>${user ? `Login sebagai <b>${escapeHtml(user.username)}</b> · <a href="/auth/logout">Logout</a>` : oauthConfigured ? '<a href="/auth/discord">Login dengan Discord</a>' : 'OAuth2 belum dikonfigurasi; endpoint privat tetap terkunci.'}</header>${adminPanel}<main>${cards}</main>${dashboardScript}</body></html>`;
}
function dashboardData(req, guild) {
  const user = session(req);
  const config = configuration(guild.id);
  const modules = buildDashboardModules({
    guildId: guild.id,
    guild,
    economy: jsonSize('economy.json'),
    moderation: jsonSize('moderation.json'),
    gaming: jsonSize('gaming.json'),
    social: jsonSize('social.json'),
    memberStats: jsonSize('member-stats.json'),
    config,
    ai: { model: process.env.OPENROUTER_MODEL || 'openrouter/free', providerConfigured: Boolean(process.env.OPENROUTER_API_KEY), knowledgeBase: hasKnowledge, usage: getAiUsageMetrics() },
  });
  return { authenticatedUser: user ? { id: user.userId, username: user.username, guildId: user.guildId } : null, sections: dashboardSections.map(([name, description]) => ({ name, description })), status: status(), metrics: metrics(), modules };
}
function staffData(guildId) {
  const moderation = jsonSize('moderation.json');
  const gaming = jsonSize('gaming.json');
  const social = jsonSize('social.json');
  const guildReports = social.reports?.[guildId] ?? [];
  const guildAudit = moderation[guildId]?._audit ?? [];
  const events = gaming.events?.[guildId] ?? [];
  const squads = gaming.squads?.[guildId] ?? [];
  const tournaments = gaming.tournaments?.[guildId] ?? [];
  const scrims = gaming.scrims?.[guildId] ?? [];
  const giveaways = Object.values(gaming.giveaways ?? {}).filter(row => row.guildId === guildId && row.status === 'active');
  return {
    generatedAt: new Date().toISOString(),
    reports: { open: guildReports.filter(row => row.status === 'open').length, recent: guildReports.slice(-20).reverse().map(({ id, reporterId, subjectId, reason, status, at, resolution, resolvedBy, resolvedAt }) => ({ id, reporterId, subjectId, reason, status, at, resolution, resolvedBy, resolvedAt })) },
    moderation: { recent: guildAudit.slice(-25).reverse() },
    events: events.filter(row => row.eventAt > Date.now()).sort((a, b) => a.eventAt - b.eventAt).slice(0, 20).map(({ id, name, at, userId, channelId }) => ({ id, name, at, createdBy: userId, channelId })),
    squads: { open: squads.filter(row => row.status === 'open').length, recent: squads.slice(-20).reverse().map(({ id, name, game, ownerId, members, capacity, status, createdAt }) => ({ id, name, game, ownerId, memberCount: members.length, capacity, status, createdAt })) },
    tournaments: tournaments.slice(-20).reverse().map(({ id, name, game, at, userId, participants }) => ({ id, name, game, at, createdBy: userId, participantCount: participants.length })),
    scrims: scrims.filter(row => row.status === 'open' && row.eventAt > Date.now()).sort((a, b) => a.eventAt - b.eventAt).slice(0, 20).map(({ id, name, game, at, userId, participants, capacity, status }) => ({ id, name, game, at, createdBy: userId, participantCount: participants.length, capacity, status })),
    activeGiveaways: giveaways.length,
  };
}
const configFile = path.resolve('data', 'server-config.json');
function readConfiguration() { try { return JSON.parse(fs.readFileSync(configFile, 'utf8')); } catch { return {}; } }
function configuration(guildId) { const data = readConfiguration()[guildId] || {}; return { autoRoleId: data.autoRoleId ?? null, verificationRoleId: data.verificationRoleId ?? null, starboardChannelId: data.starboardChannelId ?? null, welcomeChannelId: data.welcomeChannelId ?? null, goodbyeChannelId: data.goodbyeChannelId ?? null, zepetoFeedChannelId: data.zepetoFeed?.channelId ?? null }; }
async function persistConfiguration(guildId, updates) { const data = readConfiguration(); data[guildId] ??= {}; for (const [key, value] of Object.entries(updates)) { if (value === null) delete data[guildId][key]; else data[guildId][key] = value; } const { writeJsonFile } = await import('./json-persistence.js'); writeJsonFile(configFile, data); }
async function persistZepetoFeed(guildId, feed) { const data = readConfiguration(); data[guildId] ??= {}; if (feed) data[guildId].zepetoFeed = { channelId: feed.channelId, seenIds: [...new Set(feed.seenIds)].slice(-200), enabledAt: new Date().toISOString() }; else data[guildId].zepetoFeed = { disabled: true }; const { writeJsonFile } = await import('./json-persistence.js'); writeJsonFile(configFile, data); }
async function readJson(req, limit = 4096) { let body = ''; for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body) > limit) throw Object.assign(new Error('body_too_large'), { statusCode: 413 }); } try { return JSON.parse(body); } catch { throw Object.assign(new Error('invalid_json'), { statusCode: 400 }); } }
function validSnowflake(value) { return typeof value === 'string' && /^\d{17,20}$/.test(value); }
async function discordToken(code) { const response = await fetch('https://discord.com/api/v10/oauth2/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: oauth.clientId, client_secret: oauth.clientSecret, grant_type: 'authorization_code', code, redirect_uri: oauth.redirectUri }), signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_token_${response.status}`); return response.json(); }
async function discordUser(accessToken) { const response = await fetch('https://discord.com/api/v10/users/@me', { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_user_${response.status}`); return response.json(); }
async function discordGuilds(accessToken) { const response = await fetch('https://discord.com/api/v10/users/@me/guilds', { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10_000) }); if (!response.ok) throw new Error(`oauth_guilds_${response.status}`); return response.json(); }
const server = http.createServer(async (req, res) => { const url = new URL(req.url, `http://${req.headers.host || `${host}:${port}`}`); try {
  if (url.pathname !== '/healthz') {
    const clientKey = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now(); const window = (requestWindows.get(clientKey) ?? []).filter(timestamp => now - timestamp < 60_000);
    if (window.length >= requestLimit) return send(res, 429, { error: 'rate_limited' }, 'application/json; charset=utf-8', { 'Retry-After': '60' });
    window.push(now); requestWindows.set(clientKey, window);
    if (requestWindows.size > 2_000) for (const [key, timestamps] of requestWindows) if (!timestamps.some(timestamp => now - timestamp < 60_000)) requestWindows.delete(key);
  }
  if (url.pathname === '/auth/discord') { if (!oauthConfigured) return send(res, 503, { error: 'oauth_not_configured' }); const state = signed(crypto.randomBytes(24).toString('base64url')); const target = new URL('https://discord.com/oauth2/authorize'); target.search = new URLSearchParams({ client_id: oauth.clientId, response_type: 'code', scope: 'identify guilds', redirect_uri: oauth.redirectUri, state }).toString(); return send(res, 302, '', 'text/plain', { Location: target, 'Set-Cookie': `kunci_oauth_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/auth/discord; Max-Age=600` }); }
  if (url.pathname === '/auth/discord/callback') { const state = url.searchParams.get('state'); if (!oauthConfigured || !state || state !== cookieValue(req, 'kunci_oauth_state') || !validSigned(state)) return send(res, 400, { error: 'invalid_oauth_state' }); const token = await discordToken(url.searchParams.get('code') || ''); const user = await discordUser(token.access_token); const guilds = await discordGuilds(token.access_token); const guild = dashboardGuildId ? guilds.find(item => item.id === dashboardGuildId) : null; const permissions = guild ? BigInt(guild.permissions || 0) : 0n; if (dashboardGuildId && (!guild || (permissions & 0x8n) === 0n && (permissions & 0x20n) === 0n)) return send(res, 403, { error: 'dashboard_permission_required' }); const id = crypto.randomBytes(32).toString('hex'); sessions.set(id, { username: user.global_name || user.username, userId: user.id, guildId: guild?.id || null, expiresAt: Date.now() + 8 * 60 * 60_000 }); return send(res, 302, '', 'text/plain', { Location: '/', 'Set-Cookie': `kunci_session=${signed(id)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=28800` }); }
  if (url.pathname === '/auth/logout') { const id = validSigned(cookieValue(req, 'kunci_session')); if (id) sessions.delete(id); return send(res, 302, '', 'text/plain', { Location: '/', 'Set-Cookie': 'kunci_session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' }); }
  if (url.pathname === '/api/status') return send(res, 200, status());
  if (policyPages[url.pathname]) return send(res, 200, fs.readFileSync(policyPages[url.pathname], 'utf8'), 'text/html; charset=utf-8');
  if (url.pathname === '/healthz') { const botReady = Boolean(discordClient?.isReady()); return send(res, botReady ? 200 : 503, { ok: botReady, service: 'kunci-bot', botReady }); }
  if (url.pathname === '/api/commands') return send(res, 200, commands.map(command => ({ name: command.name, description: command.description, defaultMemberPermissions: command.default_member_permissions || null })));
  if (url.pathname === '/api/metrics') { if (!await dashboardAccess(req, res)) return; return send(res, 200, metrics()); }
  if (url.pathname === '/api/dashboard') { const access = await dashboardAccess(req, res); if (!access) return; return send(res, 200, dashboardData(req, access.guild)); }
  if (url.pathname === '/api/staff') { if (!await dashboardAccess(req, res)) return; return send(res, 200, staffData(dashboardGuildId)); }
  if (url.pathname === '/api/ai/test' && req.method === 'POST') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const origin = req.headers.origin; const expectedOrigin = expectedRequestOrigin(req);
    if (!origin || origin !== expectedOrigin || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return send(res, 403, { error: 'same_origin_json_required' });
    const body = await readJson(req);
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) return send(res, 400, { error: 'invalid_provider_test' });
    try { providerTestLimiter.consume(access.user.userId); }
    catch { return send(res, 429, { error: 'provider_test_rate_limited' }, 'application/json; charset=utf-8', { 'Retry-After': '300' }); }
    try {
      const { testOpenRouter } = await import('./ai.js');
      const result = await testOpenRouter();
      if (!result.configured) return send(res, 200, { configured: false, ok: false });
      return send(res, 200, { configured: true, ok: true, latencyMs: result.latencyMs });
    } catch {
      console.error('dashboard_ai_test_error provider_test_failed');
      return send(res, 502, { error: 'provider_test_failed' });
    }
  }
  if (url.pathname === '/api/staff/moderation' && req.method === 'POST') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const { user, guild, actor } = access;
    const origin = req.headers.origin; const expectedOrigin = expectedRequestOrigin(req);
    if (!origin || origin !== expectedOrigin || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return send(res, 403, { error: 'same_origin_json_required' });
    const parsed = validateDashboardModerationBody(await readJson(req));
    if (!parsed.ok) return send(res, 400, { error: 'invalid_moderation_action' });
    if (!discordClient?.isReady()) return send(res, 503, { error: 'bot_not_ready' });
    const target = await guild.members.fetch(parsed.value.userId).catch(() => null);
    const botMember = guild.members.me;
    if (!target || !botMember) return send(res, 404, { error: 'member_unavailable' });
    const authorization = dashboardModerationAuthorization({ action: parsed.value.action, actor, target, guild, botMember });
    if (!authorization.ok) return send(res, 403, { error: authorization.reason });
    const { action, userId, reason, minutes } = parsed.value;
    const auditReason = `Dashboard ${action} by ${user.username} (${user.userId}): ${reason}`.slice(0, 512);
    try {
      if (action === 'timeout') await target.timeout(minutes * 60_000, auditReason);
      else if (action === 'kick') await target.kick(auditReason);
      else await guild.members.ban(userId, { reason: auditReason });
    } catch (error) {
      console.error('dashboard_moderation_action_failed', { action, code: error?.code ?? 'unknown' });
      return send(res, 502, { error: 'discord_action_failed' });
    }
    const audited = await recordAuditSafely(async () => (await import('./moderation.js')).writeAudit, [dashboardGuildId, `dashboard_${action}`, user.userId, userId, reason], error => console.error('dashboard_audit_error', error?.message ?? 'unknown'));
    return send(res, 200, { ok: true, action, userId, audited });
  }
  if (url.pathname === '/api/staff/reports/resolve' && req.method === 'POST') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const { user, actor } = access;
    if (actor.id !== access.guild.ownerId && !actor.permissions.has('ModerateMembers')) return send(res, 403, { error: 'staff_permission_required' });
    const origin = req.headers.origin; const expectedOrigin = expectedRequestOrigin(req);
    if (!origin || origin !== expectedOrigin || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return send(res, 403, { error: 'same_origin_json_required' });
    const body = await readJson(req); const reportId = typeof body.reportId === 'string' ? body.reportId : '';
    if (!/^\d{1,20}$/.test(reportId) || typeof body.resolution !== 'string' || body.resolution.length > 500 || Object.keys(body).some(key => !['reportId', 'resolution'].includes(key))) return send(res, 400, { error: 'invalid_report_resolution' });
    const { resolveReport } = await import('./social.js');
    const result = resolveReport(dashboardGuildId, reportId, user.userId, body.resolution.trim());
    if (!result.ok) return send(res, result.reason === 'not_found' ? 404 : 409, { error: result.reason });
    const audited = await recordAuditSafely(async () => (await import('./moderation.js')).writeAudit, [dashboardGuildId, 'report_resolved', user.userId, result.row.subjectId, `report:${reportId}`], error => console.error('dashboard_audit_error', error?.message ?? 'unknown'));
    return send(res, 200, { ok: true, report: result.row, audited });
  }
  if (url.pathname === '/api/staff/roles' && req.method === 'POST') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const { user, guild, actor } = access;
    const origin = req.headers.origin; const expectedOrigin = expectedRequestOrigin(req);
    if (!origin || origin !== expectedOrigin || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return send(res, 403, { error: 'same_origin_json_required' });
    const parsed = validateDashboardRoleBody(await readJson(req));
    if (!parsed.ok) return send(res, 400, { error: 'invalid_role_change' });
    const [target, role, botMember] = await Promise.all([
      guild.members.fetch({ user: parsed.value.userId, force: true }).catch(() => null),
      guild.roles.fetch(parsed.value.roleId, { force: true }).catch(() => null),
      guild.members.fetchMe({ force: true }).catch(() => null),
    ]);
    const authorization = dashboardRoleChangeAuthorization({ action: parsed.value.action, actor, target, role, guild, botMember });
    if (!authorization.ok) return send(res, authorization.reason === 'member_or_role_unavailable' ? 404 : 403, { error: authorization.reason });
    const hasRole = target.roles.cache.has(role.id);
    if ((parsed.value.action === 'add' && hasRole) || (parsed.value.action === 'remove' && !hasRole)) return send(res, 200, { ok: true, changed: false });
    try {
      if (parsed.value.action === 'add') await target.roles.add(role, `KUNCI dashboard staff action by ${actor.id}`);
      else await target.roles.remove(role, `KUNCI dashboard staff action by ${actor.id}`);
    } catch (error) {
      console.error('dashboard_role_change_error', String(error?.code ?? 'unknown').slice(0, 40));
      return send(res, 502, { error: 'discord_role_change_failed' });
    }
    const audited = await recordAuditSafely(async () => (await import('./moderation.js')).writeAudit, [dashboardGuildId, `dashboard_role_${parsed.value.action}`, user.userId, target.id, `role:${role.id}`], error => console.error('dashboard_audit_error', error?.message ?? 'unknown'));
    return send(res, 200, { ok: true, changed: true, audited, action: parsed.value.action, userId: target.id, roleId: role.id });
  }
  if (url.pathname === '/api/config' && req.method === 'GET') { if (!await dashboardAccess(req, res)) return; return send(res, 200, configuration(dashboardGuildId)); }
  if (url.pathname === '/api/config/options' && req.method === 'GET') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const { guild } = access;
    try {
      const [roles, channels] = await Promise.all([guild.roles.fetch(), guild.channels.fetch()]);
      return send(res, 200, dashboardConfigurationOptions(guild, roles, channels));
    } catch { return send(res, 503, { error: 'guild_options_unavailable' }); }
  }
  if (url.pathname === '/api/config' && req.method === 'POST') {
    const access = await dashboardAccess(req, res); if (!access) return;
    const { user } = access;
    const origin = req.headers.origin; const expectedOrigin = expectedRequestOrigin(req);
    if (!origin || origin !== expectedOrigin || !String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return send(res, 403, { error: 'same_origin_json_required' });
    if (!discordClient?.isReady()) return send(res, 503, { error: 'bot_not_ready' });
    const body = await readJson(req); const keys = Object.keys(body); const allowed = ['autoRoleId', 'verificationRoleId', 'starboardChannelId', 'welcomeChannelId', 'goodbyeChannelId', 'zepetoFeedChannelId'];
    if (!keys.length || keys.some(key => !allowed.includes(key)) || Object.values(body).some(value => !(value === null || validSnowflake(value)))) return send(res, 400, { error: 'invalid_configuration' });
    const { guild } = access;
    const previous = configuration(dashboardGuildId);
    const feedChanged = Object.hasOwn(body, 'zepetoFeedChannelId') && body.zepetoFeedChannelId !== previous.zepetoFeedChannelId;
    let zepetoBaseline;
    if (feedChanged && body.zepetoFeedChannelId) {
      try { zepetoBaseline = await fetchZepetoArticles(); }
      catch { return send(res, 503, { error: 'zepeto_feed_source_unavailable' }); }
    }
    for (const [key, value] of Object.entries(body)) {
      if (value === null || value === previous[key]) continue;
      if (key === 'autoRoleId' || key === 'verificationRoleId') {
        const role = await guild.roles.fetch(value).catch(() => null);
        if (!roleAssignableByBot(guild, role)) return send(res, 400, { error: 'role_unavailable_or_not_manageable' });
      } else {
        const channel = await guild.channels.fetch(value).catch(() => null);
        if (!channelWritableByBot(guild, channel)) return send(res, 400, { error: 'channel_unavailable_or_not_writable' });
      }
    }
    const persistedBody = { ...body };
    delete persistedBody.zepetoFeedChannelId;
    await persistConfiguration(dashboardGuildId, persistedBody);
    if (feedChanged) {
      if (body.zepetoFeedChannelId) await persistZepetoFeed(dashboardGuildId, { channelId: body.zepetoFeedChannelId, seenIds: zepetoBaseline.map(article => article.id) });
      else await persistZepetoFeed(dashboardGuildId, null);
    }
    let audited = true;
    for (const [key, value] of Object.entries(body)) if (previous[key] !== value) {
      const recorded = await recordAuditSafely(async () => (await import('./moderation.js')).writeAudit, [dashboardGuildId, 'dashboard_config_updated', user.userId, null, `${key}:${value ?? 'disabled'}`], error => console.error('dashboard_audit_error', error?.message ?? 'unknown'));
      audited = recorded && audited;
    }
    return send(res, 200, { ok: true, audited, configuration: configuration(dashboardGuildId) });
  }
  if (url.pathname === '/api/me') { const user = session(req); return user ? send(res, 200, { user: { id: user.userId, username: user.username }, expiresAt: user.expiresAt }) : send(res, 401, { error: 'authentication_required' }); }
  return send(res, 200, page(req), 'text/html; charset=utf-8');
} catch (error) { console.error('dashboard_error', error); return send(res, 500, { error: 'dashboard_error' }); } });
server.listen(port, host, () => console.log(`KUNCI dashboard: http://${host}:${server.address().port}`));
