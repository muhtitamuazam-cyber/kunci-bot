const baseUrl = (process.env.KUNCI_BASE_URL || 'https://kunci-bot-762ce3.subhub.tr').replace(/\/$/, '');

async function get(path) {
  const response = await fetch(`${baseUrl}${path}`);
  const body = await response.text();
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${body.slice(0, 200)}`);
  try { return JSON.parse(body); } catch { return body; }
}

const health = await get('/healthz');
if (health !== 'ok' && health?.status !== 'ok' && health?.ok !== true) throw new Error('healthz did not report ok');
const status = await get('/api/status');
for (const key of ['applicationId', 'commands', 'model', 'knowledgeBase', 'oauthConfigured', 'providers']) {
  if (!(key in status)) throw new Error(`/api/status missing ${key}`);
}
if (status.commands < 61) throw new Error(`expected at least 61 commands, got ${status.commands}`);
if (status.commandRegistration?.ok !== true) throw new Error(`Discord command registration was not verified: ${status.commandRegistration?.lastErrorCode || 'pending'}`);
if (status.commandRegistration.globalCount !== status.commands) throw new Error(`Discord registered ${status.commandRegistration.globalCount} commands, expected ${status.commands}`);
if (status.knowledgeBase !== true) throw new Error('knowledge base is not enabled');
if (status.providers?.openrouter !== true) throw new Error('OpenRouter is not configured');
console.log(JSON.stringify({ baseUrl, health: 'ok', ...status }, null, 2));
