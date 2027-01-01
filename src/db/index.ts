import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import {cache} from 'react';
import { getServerEnv } from "@/lib/env";
import { poolOptions } from "./pool-options";
import * as schema from "./schema";

const globalDatabase = globalThis as typeof globalThis & { perplexPool?: Pool };
let database: ReturnType<typeof connect> | undefined;

// The Hyperdrive binding's connection string, where this Worker has one. Absent outside a request
// and on every other platform, in which case the pool connects to DATABASE_URL as before.
function hyperdriveUrl() {
  try { return (getCloudflareContext().env as { HYPERDRIVE?: { connectionString?: string } }).HYPERDRIVE?.connectionString; }
  catch { return undefined; }
}

function connect(requestScoped=false) {
  let pool = requestScoped?undefined:globalDatabase.perplexPool;
  if (!pool) {
    pool = new Pool(poolOptions({ databaseUrl: getServerEnv().DATABASE_URL, hyperdriveUrl: requestScoped ? hyperdriveUrl() : undefined, requestScoped }));
    const removedClients = new WeakSet<PoolClient>();
    if (requestScoped) pool.on("remove", (client) => removedClients.add(client));
    pool.on("error", (error, client) => {
      // Native workerd TLS can emit this late close error after pg has already
      // removed a maxUses:1 connection. It cannot affect another query. Preserve
      // all active-query errors and every other pool error (including on Node).
      if (requestScoped && client && removedClients.has(client) &&
          error.message === "This socket has been closed.") return;
      console.error(JSON.stringify({ event: "database.pool_error" }));
    });
  }
  if (!requestScoped&&process.env.NODE_ENV !== "production") globalDatabase.perplexPool = pool;
  return drizzle(pool, { schema });
}

// React memoizes within a Server Component request. In Route Handlers cache()
// intentionally creates fresh instances rather than a cross-invocation singleton.
const requestDatabase=cache(()=>connect(true));
export function getDb() {
  return process.env.DEPLOYMENT_PLATFORM==='cloudflare'?requestDatabase():database??=connect();
}
