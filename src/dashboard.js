import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { commands } from './commands.js';

const port = Number(process.env.DASHBOARD_PORT || 8787);
const hasKnowledge = fs.existsSync(path.resolve('data', 'knowledge.json'));
function jsonSize(name) { try { return JSON.parse(fs.readFileSync(path.resolve('data', name), 'utf8')); } catch { return {}; } }
const html = `<!doctype html><meta charset="utf-8"><title>KUNCI BOT Dashboard</title><style>body{font:16px system-ui;max-width:760px;margin:40px auto;padding:0 16px;background:#111;color:#eee}section{padding:18px;margin:12px 0;background:#1d1d1d;border-radius:12px}code{color:#8ee}</style><h1>KUNCI BOT</h1><section><b>Local dashboard</b><p>Application ID: <code>1545636382318272552</code></p><p>Commands: <code>${commands.length}</code></p><p>AI model: <code>${process.env.OPENROUTER_MODEL || 'openrouter/auto'}</code></p><p>Knowledge base: <code>${hasKnowledge ? 'ready' : 'missing'}</code></p></section><section>Dashboard lokal aktif. OAuth2 hanya diperlukan jika dashboard dipublikasikan online.</section>`;
http.createServer((req, res) => {
  if (req.url === '/api/status') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ applicationId: '1545636382318272552', commands: commands.length, model: process.env.OPENROUTER_MODEL || 'openrouter/auto', knowledgeBase: hasKnowledge, uptime: process.uptime() })); return; }
  if (req.url === '/api/metrics') { const economy = jsonSize('economy.json'); const moderation = jsonSize('moderation.json'); const gaming = jsonSize('gaming.json'); const social = jsonSize('social.json'); const reminders = jsonSize('reminders.json'); res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ accounts: Object.keys(economy).length, guildsWithModeration: Object.keys(moderation).length, guildsWithGaming: Object.keys(gaming.lfg ?? {}).length, guildsWithSocial: Object.keys(social.birthdays ?? {}).length, pendingReminders: Array.isArray(reminders) ? reminders.length : 0 })); return; }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html);
}).listen(port, '127.0.0.1', () => console.log(`KUNCI dashboard: http://127.0.0.1:${port}`));
