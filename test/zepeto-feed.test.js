import test from 'node:test';
import assert from 'node:assert/strict';
import { commands } from '../src/commands.js';
import { requiredCommandPermission } from '../src/command-permissions.js';
import { createZepetoFeedPoller, fetchZepetoArticles, formatZepetoAnnouncement } from '../src/zepeto-feed.js';
import { clearZepetoFeed, getZepetoFeed, setZepetoFeed } from '../src/config.js';

test('ZEPETO slash command is staff restricted and offers setup, status, preview, disable', () => {
  const command = commands.find(item => item.name === 'zepetofeed');
  assert.ok(command);
  assert.equal(command.default_member_permissions, '16');
  assert.deepEqual(command.options.map(option => option.name), ['set', 'status', 'preview', 'disable']);
  assert.equal(requiredCommandPermission('zepetofeed'), 'ManageChannels');
});

test('ZEPETO feed configuration persists a deduplicated, bounded cursor by guild', () => {
  const guildId = `feed-test-${process.pid}-${Date.now()}`;
  try {
    setZepetoFeed(guildId, { channelId: '1508210284488294511', seenIds: ['1', '1', ...Array.from({ length: 250 }, (_, index) => String(index + 2))] });
    const feed = getZepetoFeed(guildId);
    assert.equal(feed.channelId, '1508210284488294511');
    assert.equal(new Set(feed.seenIds).size, feed.seenIds.length);
    assert.equal(feed.seenIds.length, 200);
  } finally {
    clearZepetoFeed(guildId);
    assert.deepEqual(getZepetoFeed(guildId), { disabled: true });
  }
});

test('official Indonesian ZEPETO sources are merged and sorted', async () => {
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    const release = url.includes('7895504928921');
    return { ok: true, json: async () => ({ articles: [{ id: release ? 2 : 1, title: release ? 'Update fitur' : 'Pengumuman event', html_url: `https://support.zepeto.me/hc/id/articles/${release ? 2 : 1}`, created_at: release ? '2026-04-15T00:00:00Z' : '2026-04-16T00:00:00Z' }] }) };
  };
  const articles = await fetchZepetoArticles({ fetchImpl });
  assert.equal(calls.length, 2);
  assert.match(calls[0], /\/id\/sections\//);
  assert.deepEqual(articles.map(article => article.id), ['2', '1']);
  assert.equal(articles[0].kind, 'Update aplikasi');
});

test('ZEPETO source rejects nonofficial outbound article links', async () => {
  await assert.rejects(() => fetchZepetoArticles({ fetchImpl: async () => ({ ok: true, json: async () => ({ articles: [{ id: 9, title: 'Bad', html_url: 'https://attacker.invalid/x', created_at: new Date().toISOString() }] }) }) }), /invalid_article_url/);
});

test('poller skips historical baseline and posts only unseen updates without mentions', async () => {
  const sends = [];
  const feed = { channelId: 'channel', seenIds: ['old'] };
  const guild = { id: 'guild' };
  const client = { guilds: { cache: new Map([['guild', guild]]) }, channels: { fetch: async () => ({ guildId: 'guild', isTextBased: () => true, send: async payload => sends.push(payload) }) } };
  const updates = [];
  const poll = createZepetoFeedPoller(client, { getFeeds: () => feed, updateSeen: (guildId, ids) => updates.push([guildId, ids]), fetchArticles: async () => [
    { id: 'old', title: 'old', kind: 'Update aplikasi', url: 'https://support.zepeto.me/hc/id/articles/1' },
    { id: 'new', title: 'new', kind: 'Pengumuman & acara', url: 'https://support.zepeto.me/hc/id/articles/2' },
  ] });
  assert.deepEqual(await poll(), { posted: 1 });
  assert.equal(sends.length, 1);
  assert.deepEqual(sends[0].allowedMentions, { parse: [] });
  assert.match(sends[0].content, /ZEPETO Pengumuman & acara/);
  assert.deepEqual(updates, [['guild', ['old', 'new']]]);
  assert.match(formatZepetoAnnouncement({ kind: 'Update', title: 'T', url: 'https://support.zepeto.me/hc/id/articles/1' }), /support\.zepeto\.me/);
});

test('poller retains unseen article IDs if Discord delivery fails', async () => {
  let persisted;
  const guild = { id: 'guild' };
  const client = { guilds: { cache: new Map([['guild', guild]]) }, channels: { fetch: async () => ({ guildId: 'guild', isTextBased: () => true, send: async () => { throw Object.assign(new Error('no permission'), { code: 50013 }); } }) } };
  const poll = createZepetoFeedPoller(client, { getFeeds: () => ({ channelId: 'channel', seenIds: [] }), updateSeen: (_guildId, ids) => { persisted = ids; }, fetchArticles: async () => [{ id: 'retry', title: 'Retry me', kind: 'Update aplikasi', url: 'https://support.zepeto.me/hc/id/articles/2' }], logger: { error() {} } });
  await poll();
  assert.equal(persisted, undefined);
});

test('poller logs unavailable or cross-guild channels and keeps articles eligible for retry', async () => {
  const errors = [];
  const guild = { id: 'guild' };
  const client = { guilds: { cache: new Map([['guild', guild]]) }, channels: { fetch: async () => ({ guildId: 'other-guild', isTextBased: () => true }) } };
  const poll = createZepetoFeedPoller(client, {
    getFeeds: () => ({ channelId: 'channel', seenIds: [] }),
    updateSeen: () => assert.fail('unavailable channel must not advance the delivery cursor'),
    fetchArticles: async () => [{ id: 'retry', title: 'Retry me', kind: 'Update aplikasi', url: 'https://support.zepeto.me/hc/id/articles/2' }],
    logger: { error: (...args) => errors.push(args) },
  });
  assert.deepEqual(await poll(), { posted: 0 });
  assert.equal(errors[0][0], 'zepeto_feed_channel_unavailable');
  assert.match(errors[0][1], /guild:guild;channel:channel/);
});

test('poller checkpoints each successful send and drains backlogs oldest first in batches of five', async () => {
  const guild = { id: 'guild' };
  const feed = { channelId: 'channel', seenIds: [] };
  const sent = [];
  let failNext = true;
  const client = { guilds: { cache: new Map([['guild', guild]]) }, channels: { fetch: async () => ({ guildId: 'guild', isTextBased: () => true, send: async payload => {
    const id = payload.content.match(/articles\/(\d+)/)?.[1];
    if (failNext && sent.length === 1) throw new Error('temporary Discord failure');
    sent.push(id);
  } }) } };
  const updates = [];
  const articles = Array.from({ length: 7 }, (_, index) => ({ id: String(index + 1), title: `Article ${index + 1}`, kind: 'Update aplikasi', url: `https://support.zepeto.me/hc/id/articles/${index + 1}` }));
  const poll = createZepetoFeedPoller(client, { getFeeds: () => feed, updateSeen: (_guildId, ids) => { feed.seenIds = ids; updates.push(ids); }, fetchArticles: async () => articles, logger: { error() {} } });
  assert.deepEqual(await poll(), { posted: 1 });
  assert.deepEqual(feed.seenIds, ['1']);
  failNext = false;
  assert.deepEqual(await poll(), { posted: 5 });
  assert.deepEqual(sent, ['1', '2', '3', '4', '5', '6']);
  assert.deepEqual(await poll(), { posted: 1 });
  assert.deepEqual(sent, ['1', '2', '3', '4', '5', '6', '7']);
  assert.equal(updates.at(-1).length, 7);
});
