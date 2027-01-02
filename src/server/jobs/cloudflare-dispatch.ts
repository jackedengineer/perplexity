import {claimDispatch,finishDispatch} from './admission';
import {recoverJobs} from './worker';
import type {JobDatabase} from './store';
type Consume=(id:string)=>Promise<unknown>;
// Claims the next waiting job and runs it. The platform has already accepted this
// invocation, so delivery can be acknowledged before the potentially long work.
// A crash in that gap remains a QUEUED/DELIVERED job for the existing reaper.
export async function runNextCloudflareJob(db:JobDatabase,budgetKey:string,consume:Consume){
 const claim=await claimDispatch(db,budgetKey);if(!claim)return 'IDLE' as const;
 if(!await finishDispatch(db,claim,true))return 'STALE' as const;
 await consume(claim.jobId);
 return 'EXECUTED' as const;
}
// The scheduled invocation: recovery first, then at most one job. Jobs normally start from
// the queue within seconds of admission; this claim is the fallback for a lost message.
export async function dispatchCloudflareJob(db:JobDatabase,budgetKey:string,consume:Consume,enabled=true){
 await recoverJobs(db,20,budgetKey);
 if(!enabled)return 'PAUSED' as const;
 return runNextCloudflareJob(db,budgetKey,consume);
}
