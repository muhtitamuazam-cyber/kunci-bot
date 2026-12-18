const baseUrl = (process.env.KUNCI_BASE_URL || 'https://kunci-bot-762ce3.subhub.tr').replace(/\/$/, '');
const expectedApplicationId = '1545636382318272552';

async function get(path) {
  const response = await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(12_000) });
  const body = await response.text();
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status} ${body.slice(0, 200)}`);
  try { return JSON.parse(body); } catch { return body; }
}

async function expectStatus(path, expectedStatus, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, { ...options, signal: AbortSignal.timeout(12_000) });
  if (response.status !== expectedStatus) {
    const body = await response.text();
    throw new Error(`${path}: HTTP ${response.status}, expected ${expectedStatus}: ${body.slice(0, 200)}`);
  }
  return response;
}

const health = await get('/healthz');
if (health !== 'ok' && health?.status !== 'ok' && health?.ok !== true) throw new Error('healthz did not report ok');
const status = await get('/api/status');
const commands = await get('/api/commands');
for (const key of ['applicationId', 'commands', 'model', 'knowledgeBase', 'oauthConfigured', 'providers']) {
  if (!(key in status)) throw new Error(`/api/status missing ${key}`);
}
if (!Number.isInteger(status.commands) || status.commands < 1) throw new Error(`invalid registered command count: ${status.commands}`);
if (status.applicationId !== expectedApplicationId) throw new Error(`unexpected Discord Application ID: ${status.applicationId}`);
if (status.botReady !== true) throw new Error('Discord bot is not ready');
if (status.zepetoFeedGuilds < 1) throw new Error('ZEPETO announcement feed is not configured for any guild');
if (status.commandRegistration?.ok !== true) throw new Error(`Discord command registration was not verified: ${status.commandRegistration?.lastErrorCode || 'pending'}`);
if (status.commandRegistration.globalCount !== status.commands) throw new Error(`Discord registered ${status.commandRegistration.globalCount} commands, expected ${status.commands}`);
if (!Array.isArray(commands)) throw new Error('/api/commands did not return a command list');
if (commands.length !== status.commands) throw new Error(`/api/commands returned ${commands.length} commands, status reports ${status.commands}`);
const commandNames = commands.map(command => command.name);
if (new Set(commandNames).size !== commandNames.length) throw new Error('Discord command registry contains duplicate names');
const askCommands = commands.filter(command => command.name === 'ask');
if (askCommands.length !== 1) throw new Error(`expected exactly one /ask command, got ${askCommands.length}`);
if (askCommands[0].description !== 'Ajukan pertanyaan kepada asisten AI KUNCI.') {
  throw new Error(`/ask description is stale: ${askCommands[0].description}`);
}
const gifCommands = commands.filter(command => command.name === 'gif');
if (gifCommands.length !== 1 || gifCommands[0].description !== 'Cari GIF gratis tanpa API key.') {
  throw new Error(`expected one /gif command with the free-provider description, got ${gifCommands.length ? gifCommands[0].description : 'none'}`);
}
if (status.knowledgeBase !== true) throw new Error('knowledge base is not enabled');
if (status.providers?.openrouter !== true) throw new Error('OpenRouter is not configured');
if (status.oauthConfigured !== true) throw new Error('Discord OAuth dashboard is not configured');
if (status.database?.configured !== true || status.database.connected !== true) throw new Error('PostgreSQL database is not configured and connected');

const policyPages = {};
for (const [path, expectedTitle] of [
  ['/terms-of-service', 'KUNCI BOT — Terms of Service'],
  ['/privacy-policy', 'KUNCI BOT — Privacy Policy'],
]) {
  const html = await get(path);
  if (typeof html !== 'string' || !html.includes(`<title>${expectedTitle}</title>`)) {
    throw new Error(`${path} did not return its expected KUNCI BOT policy page`);
  }
  policyPages[path] = 'ok';
}

const anonymousProtectedPaths = ['/api/dashboard', '/api/staff', '/api/metrics'];
for (const path of anonymousProtectedPaths) await expectStatus(path, 401);
await expectStatus('/api/ai/test', 401, {
  method: 'POST',
  headers: { Origin: baseUrl, 'Content-Type': 'application/json' },
  body: '{}',
});

console.log(JSON.stringify({
  baseUrl,
  health: 'ok',
  commandRegistry: { count: commands.length, ask: askCommands[0], gif: gifCommands[0] },
  policyPages,
  anonymousProtectedPaths: [...anonymousProtectedPaths, 'POST /api/ai/test'],
  ...status,
}, null, 2));
