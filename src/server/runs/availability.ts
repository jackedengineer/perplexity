import {and,eq,gt,lte,sql} from 'drizzle-orm';
import {operatorUsageBuckets} from '@/db/schema';
import type {AdmissionDatabase} from './usage';
const hasCurrentWindows=(rows:Array<{kind:string}>)=>rows.length===2&&['DAY','PERIOD'].every(kind=>rows.filter(r=>r.kind===kind).length===1);
export function hasResearchCapacity(rows: Array<{kind:string;providerLimitMicroUsd:bigint;reservedProviderMicroUsd:bigint;settledProviderMicroUsd:bigint}>) {
 return hasCurrentWindows(rows)&&
  rows.every(r=>r.providerLimitMicroUsd-r.reservedProviderMicroUsd-r.settledProviderMicroUsd>=50000n);
}
// Whether the operator budget can fund another answer. This runs on every model-list read, so
// it first looks without locking: ensure_operator_day takes the lock every admission and
// settlement queues on, and it only does anything when today's row is missing.
export async function researchAvailable(db:AdmissionDatabase,budgetKey:string) {
 const read=()=>{const now=new Date();return db.select().from(operatorUsageBuckets).where(and(eq(operatorUsageBuckets.budgetKey,budgetKey),lte(operatorUsageBuckets.startsAt,now),gt(operatorUsageBuckets.endsAt,now))).limit(3);};
 const current=await read();
 if(hasCurrentWindows(current))return hasResearchCapacity(current);
 await db.execute(sql`SELECT ensure_operator_day(${budgetKey})`);
 return hasResearchCapacity(await read());
}
