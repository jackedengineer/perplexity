import handler from './.open-next/worker.js';
import {runCloudflareMaintenance} from './src/server/operations/cloudflare-scheduled.ts';
import {runCloudflarePaidTick,runCloudflareQueuedJob} from './src/server/jobs/cloudflare-runtime.ts';
import {documentsActive} from './src/server/documents/activity.ts';

const worker={
 fetch:handler.fetch,
 async scheduled(event,env,ctx){
  if(event.cron!=='* * * * *')throw new Error('Unknown maintenance schedule');
  // Invoke the generated handler directly. No public self-fetch, arbitrary
  // target, database credential or provider request is exposed by this wrapper.
  await runCloudflareMaintenance(env,event.scheduledTime,request=>handler.fetch(request,env,ctx),async force=>{
   const started=performance.now(),outcome=await runCloudflarePaidTick(env,env.PAID_ACTIVITY,force);
   console.info(JSON.stringify({event:'jobs.cloudflare_tick',outcome,durationMs:Math.round(performance.now()-started)}));
  },()=>documentsActive(env.PAID_ACTIVITY));
 },
 // Each message starts at most one Deep Research job in its own invocation. Always
 // acknowledged: the job's state lives in Postgres, and an uncertain paid step is never repeated.
 async queue(batch,env){
  for(const message of batch.messages){
   const started=performance.now();let outcome='FAILED';
   try{outcome=await runCloudflareQueuedJob(env);}catch{/* The reaper settles whatever was left. */}
   console.info(JSON.stringify({event:'jobs.cloudflare_queue',outcome,durationMs:Math.round(performance.now()-started)}));
   message.ack();
  }
 },
};
export default worker;
