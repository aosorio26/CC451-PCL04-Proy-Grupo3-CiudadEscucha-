import pg from 'pg';
import { AsyncLocalStorage } from 'node:async_hooks';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
export const dataDir = path.resolve(process.env.DATA_DIR || './data');
mkdirSync(dataDir, { recursive: true });
const url = process.env.DATABASE_URL;
if (!url) throw new Error('Configura DATABASE_URL para conectar PostgreSQL. Consulta DEPLOYMENT.md.');
const context = new AsyncLocalStorage();
pg.types.setTypeParser(20, v => { const n = Number(v); if (!Number.isSafeInteger(n)) throw Error('Entero fuera de rango'); return n; });
let pool;
const embedded = url === 'pglite://test' && process.env.NODE_ENV === 'test';
if (embedded) {
  const { PGlite } = await import('@electric-sql/pglite');
  pool = new PGlite();
} else {
  if (!/^postgres(ql)?:\/\//.test(url)) throw Error('DATABASE_URL debe ser una URL PostgreSQL.');
  const connection = new URL(url);
  // Railway accepts the PEM directly; a certificate file remains supported locally.
  const inlineCA = process.env.SUPABASE_CA_CERT?.trim().replace(/\\n/g, '\n');
  const ca = inlineCA || (process.env.PGSSLROOTCERT
    ? readFileSync(process.env.PGSSLROOTCERT, 'utf8') : undefined);
  if (ca) {
    // pg-connection-string can replace the entire explicit SSL object.
    for (const key of [...connection.searchParams.keys()]) {
      if (key.toLowerCase().startsWith('ssl') || key.toLowerCase() === 'uselibpqcompat') connection.searchParams.delete(key);
    }
  }
  pool = new pg.Pool({ connectionString: connection.toString(), max: Number(process.env.DB_POOL_MAX || 5), connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000,
    ...(ca ? {ssl: {rejectUnauthorized: true, ca}} : {}) });
  pool.on('error', () => console.error('Conexión PostgreSQL interrumpida.'));
}
export function postgresSQL(sql) {
  let index = 0;
  sql = sql.replace(/'(?:''|[^'])*'|\?/g, part => part === '?' ? '$' + (++index) : part);
  if (/INSERT OR IGNORE/i.test(sql)) sql = sql.replace(/INSERT OR IGNORE/i, 'INSERT').replace(/;?\s*$/, ' ON CONFLICT DO NOTHING');
  return sql;
}
export async function query(sql, args = []) {
  const current = context.getStore();
  if(current || embedded) return (current || pool).query(postgresSQL(sql),args);
  const client=await pool.connect();
  try {await client.query('SET search_path TO ciudad_escucha');return await client.query(postgresSQL(sql),args);}
  finally {client.release();}
}
export const all = async (sql, ...args) => (await query(sql, args)).rows;
export const one = async (sql, ...args) => (await all(sql, ...args))[0];
export const run = async (sql, ...args) => { const r = await query(sql, args); return {changes: r.rowCount ?? r.affectedRows ?? 0}; };
export async function transaction(fn) {
  if (context.getStore()) return fn();
  if (embedded) return pool.transaction(client => context.run(client, fn));
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SET LOCAL search_path TO ciudad_escucha');
    const result = await context.run(client, fn);
    await client.query('COMMIT');
    return result;
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
export const db = {close: () => embedded ? pool.close() : pool.end()};
// Dedicated schema keeps application tables outside the Supabase public REST API.
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
await transaction(async () => {
  if (!embedded) await query('SELECT pg_advisory_xact_lock(4512026)');
  await query('CREATE SCHEMA IF NOT EXISTS ciudad_escucha');
  await query('SET LOCAL search_path TO ciudad_escucha');
  for (const statement of schema.split(';').filter(s => s.trim())) await query(statement);
  const lifecycle = readFileSync(new URL('./migrations/004-report-lifecycle.sql', import.meta.url), 'utf8');
  for (const statement of lifecycle.split(';').filter(s => s.trim())) await query(statement);
  const initialStatus = readFileSync(new URL('./migrations/005-report-initial-status.sql', import.meta.url), 'utf8');
  for (const statement of initialStatus.split(';').filter(s => s.trim())) await query(statement);
});
if (embedded) await query('SET search_path TO ciudad_escucha');
