import type { PoolConfig } from "pg";

type Source = { databaseUrl: string; hyperdriveUrl?: string; requestScoped: boolean };

// The settings for one database pool. On Cloudflare a pool lives for one request and its
// connections are reused by that request's queries: an answer runs dozens of transactions, and
// opening a TLS session for each was most of its database time. Where a Hyperdrive binding exists
// the pool connects to it, which keeps warm connections to Postgres beside the Worker.
export function poolOptions({ databaseUrl, hyperdriveUrl, requestScoped }: Source): PoolConfig {
  const shared: PoolConfig = { max: 3, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000, query_timeout: 10_000 };
  // Hyperdrive documents no support for per-session startup settings, so the statement timeout
  // and application name are not sent through it. The 10s query timeout above still applies.
  if (requestScoped && hyperdriveUrl) return { ...shared, connectionString: hyperdriveUrl };
  return {
    ...shared, connectionString: databaseUrl, statement_timeout: 10_000,
    keepAlive: true, keepAliveInitialDelayMillis: 10_000, application_name: "perplex-web",
  };
}
