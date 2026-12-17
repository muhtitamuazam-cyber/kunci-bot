export async function findCommonsGif(query, fetchImpl = fetch) {
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery || cleanQuery.length > 120) return null;
  const search = new URL('https://commons.wikimedia.org/w/api.php');
  search.search = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `${cleanQuery} filetype:gif`, gsrnamespace: '6', gsrlimit: '8', prop: 'imageinfo', iiprop: 'url|mime', iiurlwidth: '480', format: 'json', origin: '*' });
  const response = await fetchImpl(search, { headers: { 'User-Agent': 'KUNCI-BOT/1.0 (Discord community bot)' }, signal: AbortSignal.timeout(8_000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) return null;
  const rows = Object.values(data.query?.pages ?? {}).filter(page => page.imageinfo?.[0]?.mime === 'image/gif');
  return rows[Math.floor(Math.random() * rows.length)]?.imageinfo?.[0]?.thumburl || rows[0]?.imageinfo?.[0]?.url || null;
}

export async function findGifSnapGif(query, fetchImpl = fetch) {
  const cleanQuery = String(query ?? '').trim();
  if (!cleanQuery || cleanQuery.length > 120) return null;
  const search = new URL('https://gifsnap.com/api/v1/gifs/search');
  search.search = new URLSearchParams({ q: cleanQuery, page: '1', limit: '8' });
  const response = await fetchImpl(search, { headers: { 'User-Agent': 'KUNCI-BOT/1.0 (Discord community bot)' }, signal: AbortSignal.timeout(8_000) });
  if (!response.ok) return null;
  const data = await response.json().catch(() => ({}));
  const rows = Array.isArray(data.data) ? data.data : [];
  const valid = rows.filter(row => {
    if (row?.type !== 'gif' || typeof row.url !== 'string' || row.url.length > 2048) return false;
    try {
      const url = new URL(row.url);
      return url.protocol === 'https:' && url.hostname === 'media.gifsnap.com' && !url.username && !url.password;
    } catch { return false; }
  });
  if (!valid.length) return null;
  const selected = valid[Math.floor(Math.random() * valid.length)];
  return { url: selected.url, source: typeof selected.source === 'string' ? selected.source.slice(0, 40) : 'GifSnap' };
}
