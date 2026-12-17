import pg from 'pg';
import { assertSafePostgresConnectionString } from './database-config.js';

const { Pool } = pg;
let pool;
let initPromise;
let state = { configured: databaseConfigured(), connected: false, lastError: null };

export function databaseConfigured() { return Boolean(process.env.DATABASE_URL); }

function connectionString() {
  const raw = assertSafePostgresConnectionString(process.env.DATABASE_URL);
  if (!raw) return raw;
  try {
    const url = new URL(raw);
    // Supabase direct database hosts may be IPv6-only from low-cost hosts.
    // Prefer the transaction pooler while preserving the existing password.
    const match = url.hostname.match(/^db\.([a-z0-9]+)\.supabase\.co$/i);
    const poolerHost = process.env.SUPABASE_POOLER_HOST || 'aws-1-eu-west-1.pooler.supabase.com';
    if (match && poolerHost) {
      url.hostname = poolerHost;
      url.port = process.env.SUPABASE_POOLER_PORT || '6543';
      if (url.username === 'postgres') url.username = `postgres.${match[1]}`;
      url.searchParams.delete('sslmode');
      return url.toString();
    }
    // pg's connection-string parser can override the explicit SSL options
    // below when sslmode=require is present; keep TLS enabled by the Pool
    // config while allowing Supabase's certificate chain in this runtime.
    url.searchParams.delete('sslmode');
    return url.toString();
  } catch { /* fall back to the supplied connection string */ }
  return raw;
}

export async function initDatabase() {
  if (!databaseConfigured()) return state;
  if (state.connected) return state;
  if (initPromise) return initPromise;
  if (!pool) {
    try {
      const created = new Pool({ connectionString: connectionString(), ssl: { rejectUnauthorized: false }, max: 3, connectionTimeoutMillis: 3000, idleTimeoutMillis: 10000, statement_timeout: 5000 });
      pool = attachPoolErrorHandler(created);
    }
    catch (error) { markDatabaseError(error); throw error; }
  }
  initPromise = (async () => {
    let client;
    try {
      client = await pool.connect();
      await client.query(`
        create table if not exists kunci_audit_events (
          id bigserial primary key,
          guild_id text not null,
          event_type text not null,
          actor_id text,
          subject_id text,
          detail text,
          created_at timestamptz not null default now()
        );
        create index if not exists kunci_audit_events_guild_created_idx
          on kunci_audit_events (guild_id, created_at desc);
        create table if not exists kunci_runtime_checks (
          name text primary key,
          checked_at timestamptz not null default now(),
          ok boolean not null,
          detail text
        );
        insert into kunci_runtime_checks(name, ok, detail)
          values ('database_connection', true, 'PostgreSQL reachable')
          on conflict (name) do update set checked_at=now(), ok=excluded.ok, detail=excluded.detail;
      `);
      state = { configured: true, connected: true, lastError: null };
      return state;
    } catch (error) {
      markDatabaseError(error);
      throw error;
    } finally { client?.release(); initPromise = null; }
  })();
  return initPromise;
}

export function getDatabaseStatus() { return { ...state }; }

// node-postgres emits 'error' on the pool when an idle client loses its
// connection. Without a listener Node treats it as an uncaught exception and
// the whole bot process exits (observed on the free HOKAS host during
// PostgreSQL network timeouts). Keep the process alive; the pool will open a
// fresh client on the next query and the retry loop restores snapshots.
export function attachPoolErrorHandler(targetPool, log = console.error) {
  targetPool.on('error', error => {
    markDatabaseError(error);
    log('postgres_pool_error', state.lastError);
  });
  return targetPool;
}

export function markDatabaseConnected() {
  state = { configured: true, connected: true, lastError: null };
}

export function getDatabasePool() { return pool; }

export function markDatabaseError(error) {
  state = { configured: true, connected: false, lastError: String(error?.message ?? error).replace(/postgres(?:ql)?:\/\/[^\s]+/gi, 'postgresql://[redacted]') };
}

export function recordAuditEvent(event) {
  if (!pool) return;
  pool.query(
    'insert into kunci_audit_events(guild_id,event_type,actor_id,subject_id,detail) values($1,$2,$3,$4,$5)',
    [event.guildId, event.type, event.actorId ?? null, event.subjectId ?? null, event.detail ?? null],
  ).catch(error => console.error('database_audit_error', error.message));
}

export async function closeDatabase() { if (pool) await pool.end(); }
