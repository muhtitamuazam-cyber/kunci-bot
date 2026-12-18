import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';

const MAX_BYTES = 8 * 1024 * 1024;
const MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

export function isPublicIpv4(address) {
  if (net.isIP(address) !== 4) return false;
  const [a, b, c] = address.split('.').map(Number);
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && (b === 0 || b === 2 || b === 168 || (b === 88 && c === 99))) return false;
  if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

export function parseEmojiAssetUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('invalid_url');
  let url;
  try { url = new URL(value); } catch { throw new Error('invalid_url'); }
  const host = url.hostname.toLowerCase();
  const bareHost = host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) throw new Error('https_required');
  if (!host || net.isIP(bareHost) || host.includes(':') || /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(host)) throw new Error('invalid_host');
  return url;
}

export function isValidEmojiName(name) {
  return typeof name === 'string' && /^[A-Za-z0-9_]{2,32}$/.test(name);
}

function matchesImageSignature(buffer, mimeType) {
  if (mimeType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (mimeType === 'image/gif') return buffer.length >= 6 && /^GIF8[79]a$/.test(buffer.subarray(0, 6).toString('ascii'));
  if (mimeType === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export async function downloadEmojiAsset(value, { lookup = dns.lookup, request = https.request } = {}) {
  const url = parseEmojiAssetUrl(value);
  let records;
  try { records = await lookup(url.hostname, { all: true, verbatim: true }); }
  catch { throw new Error('dns_failed'); }
  const address = records.find(record => record.family === 4 && isPublicIpv4(record.address))?.address;
  if (!address) throw new Error('public_address_required');

  return new Promise((resolve, reject) => {
    let settled = false;
    let req;
    const fail = code => {
      if (settled) return;
      settled = true;
      req?.destroy();
      reject(new Error(code));
    };
    try {
      req = request(url, {
        method: 'GET',
        headers: { Accept: 'image/png,image/jpeg,image/gif,image/webp', 'User-Agent': 'KUNCI-BOT/1.0' },
        servername: url.hostname,
        lookup: (_hostname, _options, callback) => callback(null, address, 4),
      });
      req.setTimeout(10_000, () => fail('request_timeout'));
      req.once('error', () => fail('request_failed'));
      req.once('response', response => {
        if (response.statusCode !== 200) return fail('response_not_ok');
        const mimeType = String(response.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
        if (!MIME_TYPES.has(mimeType)) return fail('unsupported_image_type');
        const contentLength = response.headers['content-length'];
        if (contentLength !== undefined && (!/^\d+$/.test(String(contentLength)) || Number(contentLength) > MAX_BYTES)) return fail('file_too_large');
        const chunks = [];
        let size = 0;
        response.on('data', chunk => {
          const buffer = Buffer.from(chunk);
          size += buffer.length;
          if (size > MAX_BYTES) return fail('file_too_large');
          chunks.push(buffer);
        });
        response.once('aborted', () => fail('request_failed'));
        response.once('error', () => fail('request_failed'));
        response.once('end', () => {
          if (settled) return;
          const buffer = Buffer.concat(chunks, size);
          if (!matchesImageSignature(buffer, mimeType)) return fail('invalid_image');
          settled = true;
          resolve(`data:${mimeType};base64,${buffer.toString('base64')}`);
        });
      });
      req.end();
    } catch { fail('request_failed'); }
  });
}
