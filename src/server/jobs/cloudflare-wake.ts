import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';
import {workerBudgetKey} from './configuration';
import {markPaidActivity,type PaidActivityStore} from './paid-activity';
export async function wakeCloudflareJobs(){
 if(process.env.JOB_EXECUTION_BACKEND!=='cloudflare')return;
 const {env}=getCloudflareContext();
 await markPaidActivity((env as unknown as {PAID_ACTIVITY?:PaidActivityStore}).PAID_ACTIVITY,workerBudgetKey());
}
type JobQueue={send:(body:unknown,options?:{delaySeconds?:number})=>Promise<unknown>};
// Asks the queue to start a job now instead of at the next cron minute. Where the Worker has no
// JOB_QUEUE binding, or the send fails, the cron still claims the job, so this never throws.
// The short delay lets the admission that called this commit before a consumer looks.
export async function signalCloudflareJob(){
 if(process.env.JOB_EXECUTION_BACKEND!=='cloudflare')return;
 try{
  const queue=(getCloudflareContext().env as unknown as {JOB_QUEUE?:JobQueue}).JOB_QUEUE;
  if(!queue)return;
  await Promise.race([queue.send({kind:'job-admitted'},{delaySeconds:2}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),1500))]);
 }catch{console.warn(JSON.stringify({event:'jobs.queue_signal',outcome:'UNAVAILABLE'}));}
}
