type Environment=Record<string,string|undefined>;
export async function runCloudflareMaintenance(env:Environment,scheduledTime:number,dispatch:(request:Request)=>Promise<Response>,paidTick:(force:boolean)=>Promise<unknown>,documentsActive?:()=>Promise<boolean>){
 if(env.APPLICATION_ENV!=='production'||env.DEPLOYMENT_PLATFORM!=='cloudflare'||env.BETTER_AUTH_URL!=='https://perplexity.jacked.dev'||!Number.isFinite(scheduledTime))throw new Error('Scheduled environment unavailable');
 const valid=(value:string|undefined)=>!!value&&/^[A-Za-z0-9_-]{32,256}$/u.test(value);
 if(!valid(env.CRON_SECRET))throw new Error('Scheduled credentials unavailable');
 // The only job backend. Without it jobs, billing recovery and cleanup would silently stop.
 if(env.JOB_EXECUTION_BACKEND!=='cloudflare')throw new Error('Cloudflare job backend required');
 const hourly=new Date(scheduledTime).getUTCMinutes()===0;
 const endpoints:string[]=[];
 if(hourly)endpoints.push('/api/internal/recovery');
 // Finishes embedding any uploaded document whose background task was cut short. Every sweep
 // queries the database, so an idle minute must skip it or Neon's compute never sleeps.
 if(env.ENABLE_DOCUMENTS==='true'&&(hourly||await documentsActive?.().catch(()=>false)))endpoints.push('/api/internal/documents');
 const tasks=endpoints.map(async path=>{
  const response=await dispatch(new Request('https://perplexity.jacked.dev'+path,{headers:{authorization:'Bearer '+env.CRON_SECRET,'user-agent':'perplex-cloudflare-cron/1.0'},signal:AbortSignal.timeout(30000)}));
  await response.body?.cancel();if(!response.ok)throw new Error('Maintenance unavailable');
 });
 tasks.push(Promise.resolve().then(()=>paidTick(hourly)).then(()=>{}));
 // Recovery paths finish independently; one unavailable service cannot suppress
 // settlement in the other. The long job runs under the scheduled invocation.
 const results=await Promise.allSettled(tasks);
 for(const result of results)if(result.status==='rejected')throw result.reason;
}
