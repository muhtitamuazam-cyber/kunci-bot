const SOURCES = Object.freeze([
  { kind: 'Pengumuman & acara', url: 'https://support.zepeto.me/api/v2/help_center/id/sections/900000840946/articles.json?sort_by=created_at&sort_order=desc&per_page=30' },
  { kind: 'Update aplikasi', url: 'https://support.zepeto.me/api/v2/help_center/id/sections/7895504928921/articles.json?sort_by=created_at&sort_order=desc&per_page=30' },
]);

export async function fetchZepetoArticles({ fetchImpl = fetch, signal } = {}) {
  const results = await Promise.all(SOURCES.map(async source => {
    const response = await fetchImpl(source.url, { headers: { accept: 'application/json' }, signal: signal ?? AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error(`zepeto_feed_http_${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload.articles)) throw new Error('zepeto_feed_invalid_response');
    return payload.articles.map(article => {
      const url = new URL(article.html_url);
      if (url.protocol !== 'https:' || url.hostname !== 'support.zepeto.me') throw new Error('zepeto_feed_invalid_article_url');
      return {
        id: String(article.id), kind: source.kind,
        title: String(article.title ?? '').replace(/\s+/g, ' ').trim().slice(0, 250),
        url: url.href, createdAt: article.created_at,
      };
    }).filter(article => article.title && article.id);
  }));
  const unique = new Map(results.flat().map(article => [article.id, article]));
  return [...unique.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

export function formatZepetoAnnouncement(article) {
  return `📣 **ZEPETO ${article.kind}**\n${article.title}\n${article.url}`;
}

export async function pollZepetoFeed(client, { getFeeds, updateSeen, fetchArticles = fetchZepetoArticles, logger = console } = {}) {
  const articles = await fetchArticles();
  let posted = 0;
  for (const guild of client.guilds.cache.values()) {
    const feed = getFeeds(guild.id);
    if (!feed?.channelId) continue;
    const known = new Set(feed.seenIds ?? []);
    const unseen = articles.filter(article => !known.has(article.id));
    if (!unseen.length) continue;
    try {
      const channel = await client.channels.fetch(feed.channelId);
      if (!channel?.isTextBased() || !channel.guildId || channel.guildId !== guild.id) {
        logger.error('zepeto_feed_channel_unavailable', `guild:${guild.id};channel:${feed.channelId}`);
        continue;
      }
      for (const article of unseen.slice(0, 5)) {
        await channel.send({ content: formatZepetoAnnouncement(article), allowedMentions: { parse: [] } });
        known.add(article.id);
        posted++;
        await updateSeen(guild.id, [...known]);
      }
    } catch (error) {
      logger.error('zepeto_feed_delivery_error', `guild:${guild.id};channel:${feed.channelId};code:${String(error?.code ?? error?.message ?? 'unknown').slice(0, 80)}`);
    }
  }
  return { posted };
}

export function createZepetoFeedPoller(client, dependencies) {
  let running = false;
  return async function poll() {
    if (running) return { posted: 0, skipped: true };
    running = true;
    try { return await pollZepetoFeed(client, dependencies); }
    finally { running = false; }
  };
}
