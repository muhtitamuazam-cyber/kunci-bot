import pg from 'pg';

const { Pool } = pg;
let pool;
let state = { configured: databaseConfigured(), connected: false };

export function databaseConfigured() { return Boolean(process.env.DATABASE_URL); }

export async function initDatabase() {
  if (!databaseConfigured()) return state;
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, max: 3 });
  const client = await pool.connect();
  try {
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
    state = { configured: true, connected: true };
    return state;
  } finally { client.release(); }
}

export function getDatabaseStatus() { return { ...state }; }

export function recordAuditEvent(event) {
  if (!pool) return;
  pool.query(
    'insert into kunci_audit_events(guild_id,event_type,actor_id,subject_id,detail) values($1,$2,$3,$4,$5)',
    [event.guildId, event.type, event.actorId ?? null, event.subjectId ?? null, event.detail ?? null],
  ).catch(error => console.error('database_audit_error', error.message));
}

export async function closeDatabase() { if (pool) await pool.end(); }
