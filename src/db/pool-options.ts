import type { PoolConfig } from "pg";

type Source = { databaseUrl: string; hyperdriveUrl?: string; requestScoped: boolean };

// The settings for one database pool. On Cloudflare a request opens a connection per query or
// transaction, so where a Hyperdrive binding exists the pool connects to it: Hyperdrive keeps warm
// connections to Postgres beside the Worker, which turns each of those opens into a local hop
// instead of a fresh TLS session with the database's pooler.
export function poolOptions({ databaseUrl, hyperdriveUrl, requestScoped }: Source): PoolConfig {
  const shared: PoolConfig = { max: 3, connectionTimeoutMillis: 5_000, idleTimeoutMillis: 30_000, query_timeout: 10_000 };
  // Workers must not reuse another invocation's I/O. Transactions still use one checked-out
  // client; releasing it closes that connection afterwards.
  const scope: PoolConfig = requestScoped ? { maxUses: 1 } : {};
  // Hyperdrive documents no support for per-session startup settings, so the statement timeout
  // and application name are not sent through it. The 10s query timeout above still applies.
  if (requestScoped && hyperdriveUrl) return { ...shared, ...scope, connectionString: hyperdriveUrl };
  return {
    ...shared, ...scope, connectionString: databaseUrl, statement_timeout: 10_000,
    keepAlive: true, keepAliveInitialDelayMillis: 10_000, application_name: "perplex-web",
  };
}
