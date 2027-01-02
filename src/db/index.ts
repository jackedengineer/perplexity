import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, type PoolClient } from "pg";
import { getServerEnv } from "@/lib/env";
import { poolOptions } from "./pool-options";
import * as schema from "./schema";

const globalDatabase = globalThis as typeof globalThis & { perplexPool?: Pool };
let database: ReturnType<typeof connect> | undefined;

// This request's Cloudflare context: OpenNext creates one object per invocation. Absent outside
// a request and on every other platform.
function requestContext() {
  try { return getCloudflareContext() as unknown as { env: { HYPERDRIVE?: { connectionString?: string } } }; }
  catch { return undefined; }
}

function connect(requestScoped=false) {
  let pool = requestScoped?undefined:globalDatabase.perplexPool;
  if (!pool) {
    pool = new Pool(poolOptions({ databaseUrl: getServerEnv().DATABASE_URL, hyperdriveUrl: requestScoped ? requestContext()?.env.HYPERDRIVE?.connectionString : undefined, requestScoped }));
    const removedClients = new WeakSet<PoolClient>();
    if (requestScoped) pool.on("remove", (client) => removedClients.add(client));
    pool.on("error", (error, client) => {
      // Native workerd TLS can emit this late close error after pg has already
      // removed the connection. It cannot affect another query. Preserve
      // all active-query errors and every other pool error (including on Node).
      if (requestScoped && client && removedClients.has(client) &&
          error.message === "This socket has been closed.") return;
      console.error(JSON.stringify({ event: "database.pool_error" }));
    });
  }
  if (!requestScoped&&process.env.NODE_ENV !== "production") globalDatabase.perplexPool = pool;
  return drizzle(pool, { schema });
}

// One pool per Workers request, never shared between requests: a Worker must not use another
// invocation's I/O. The pool is kept against the request's own context object, so Server
// Components and Route Handlers of one request share its connections. With no context to key
// on, every call gets a fresh pool.
const requestDatabases=new WeakMap<object,ReturnType<typeof connect>>();
function requestDatabase() {
  const context=requestContext();
  if(!context)return connect(true);
  let scoped=requestDatabases.get(context);
  if(!scoped)requestDatabases.set(context,scoped=connect(true));
  return scoped;
}
export function getDb() {
  return process.env.DEPLOYMENT_PLATFORM==='cloudflare'?requestDatabase():database??=connect();
}
