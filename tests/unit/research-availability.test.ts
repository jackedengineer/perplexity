import {expect,it} from 'vitest';
import {hasResearchCapacity} from '@/server/runs/availability';
const row={kind:'DAY',providerLimitMicroUsd:400000n,reservedProviderMicroUsd:198184n,settledProviderMicroUsd:1816n};
it('requires exactly one day and period with enough room for a complete run',()=>{
 expect(hasResearchCapacity([])).toBe(false);
 expect(hasResearchCapacity([row,row])).toBe(false);
 expect(hasResearchCapacity([row,{...row,kind:'PERIOD'}])).toBe(true);
 expect(hasResearchCapacity([row,{...row,kind:'PERIOD',reservedProviderMicroUsd:349000n}])).toBe(false);
 expect(hasResearchCapacity([row,{...row,kind:'PERIOD',reservedProviderMicroUsd:348184n}])).toBe(true);
});

import {researchAvailable} from '@/server/runs/availability';
import type {AdmissionDatabase} from '@/server/runs/usage';
// A stand-in database: each read returns the next queued set of rows; execute() counts lock-taking calls.
function database(reads:unknown[][]){
 let executed=0;
 const db={select:()=>({from:()=>({where:()=>({limit:async()=>reads.shift()??[]})})}),execute:async()=>{executed++;}};
 return {db:db as unknown as AdmissionDatabase,executed:()=>executed};
}
it('reads availability without the operator lock when today\'s windows exist',async()=>{
 const {db,executed}=database([[row,{...row,kind:'PERIOD'}]]);
 expect(await researchAvailable(db,'research')).toBe(true);
 expect(executed()).toBe(0);
});
it('creates today\'s window under the lock only when it is missing',async()=>{
 const {db,executed}=database([[{...row,kind:'PERIOD'}],[row,{...row,kind:'PERIOD'}]]);
 expect(await researchAvailable(db,'research')).toBe(true);
 expect(executed()).toBe(1);
});
