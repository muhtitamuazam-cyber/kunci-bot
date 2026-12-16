import fs from 'node:fs';
import path from 'node:path';
const endpoint = 'https://openrouter.ai/api/v1/chat/completions';
const model = process.env.OPENROUTER_MODEL || 'openrouter/auto';
function knowledge() { try { return fs.readFileSync(path.resolve('data', 'knowledge.json'), 'utf8'); } catch { return '{}'; } }

export async function askOpenRouter(question) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return { configured: false };
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_SITE_URL || 'https://discord.com',
      'X-Title': process.env.OPENROUTER_APP_NAME || 'KUNCI BOT',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: `Kamu adalah asisten KUNCI BOT. Jawab dalam Bahasa Indonesia secara ringkas. Jangan mengarang aturan atau fakta komunitas. Knowledge base lokal:\n${knowledge()}` },
        { role: 'user', content: question },
      ],
      temperature: 0.4,
      max_tokens: 700,
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.message || `OpenRouter HTTP ${response.status}`);
  return { configured: true, text: data?.choices?.[0]?.message?.content?.trim() || 'Model tidak mengembalikan jawaban.' };
}
