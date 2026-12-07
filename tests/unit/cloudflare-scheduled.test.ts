import {expect,it,vi} from 'vitest';
import {runCloudflareMaintenance} from '@/server/operations/cloudflare-scheduled';
import {shouldRunPaidTick,type PaidActivityStore} from '@/server/jobs/paid-activity';
import {documentsActive,markDocumentsActivity} from '@/server/documents/activity';
const env={APPLICATION_ENV:'production',DEPLOYMENT_PLATFORM:'cloudflare',BETTER_AUTH_URL:'https://perplexity.jacked.dev',CRON_SECRET:'r'.repeat(40),JOBS_CRON_SECRET:'j'.repeat(40)};
it('invokes only fixed internal maintenance paths, never arbitrary URLs or paid inference',async()=>{
 const requests:Request[]=[],fetcher=vi.fn(async(request:Request)=>{requests.push(request);return new Response('{}');});
 await runCloudflareMaintenance(env,Date.UTC(2026,10,2,10,1),fetcher);
 expect(requests.map(r=>r.url)).toEqual(['https://perplexity.jacked.dev/api/internal/jobs-dispatch']);
 expect(requests[0].headers.get('authorization')).toBe('Bearer '+env.JOBS_CRON_SECRET);
 requests.length=0;await runCloudflareMaintenance(env,Date.UTC(2026,10,2,11,0),fetcher);
 expect(requests.map(r=>new URL(r.url).pathname)).toEqual(['/api/internal/jobs-dispatch','/api/internal/recovery']);
 expect(requests.every(r=>r.method==='GET'&&r.body===null)).toBe(true);
});
it('fails closed on other environments, malformed credentials and unsuccessful maintenance',async()=>{
 const fetcher=vi.fn(async()=>new Response('{}'));
 for(const patch of [{APPLICATION_ENV:'development'},{BETTER_AUTH_URL:'https://attacker.test'},{JOBS_CRON_SECRET:''},{CRON_SECRET:'short'}]){
  await expect(runCloudflareMaintenance({...env,...patch},Date.now(),fetcher)).rejects.toThrow();
 }
 expect(fetcher).not.toHaveBeenCalled();
 await expect(runCloudflareMaintenance(env,Date.now(),async()=>new Response('{}',{status:503}))).rejects.toThrow('Maintenance unavailable');
});
it('runs native paid maintenance directly and keeps hourly recovery independent of worker failure',async()=>{
 const fetcher=vi.fn(async(request:Request)=>{void request;return new Response('{}');}),paid=vi.fn(async(force:boolean)=>{void force;}),native={...env,JOB_EXECUTION_BACKEND:'cloudflare',JOBS_CRON_SECRET:undefined};
 await runCloudflareMaintenance(native,Date.UTC(2026,10,2,10,1),fetcher,paid);
 expect(paid).toHaveBeenCalledWith(false);expect(fetcher).not.toHaveBeenCalled();
 paid.mockRejectedValueOnce(new Error('Native job unavailable'));
 await expect(runCloudflareMaintenance(native,Date.UTC(2026,10,2,11,0),fetcher,paid)).rejects.toThrow('Native job unavailable');
 expect(paid).toHaveBeenLastCalledWith(true);expect(fetcher).toHaveBeenCalledOnce();
 expect(new URL(fetcher.mock.calls[0][0].url).pathname).toBe('/api/internal/recovery');
 expect(fetcher.mock.calls[0][0].headers.get('authorization')).toBe('Bearer '+env.CRON_SECRET);
});
it('does not silently fall back to Trigger when native maintenance was selected',async()=>{
 const fetcher=vi.fn(async()=>new Response('{}'));
 await expect(runCloudflareMaintenance({...env,JOB_EXECUTION_BACKEND:'cloudflare'},Date.now(),fetcher)).rejects.toThrow('Native maintenance unavailable');
 expect(fetcher).not.toHaveBeenCalled();
});
// Neon bills while its compute is awake and sleeps after five idle minutes, so anything that
// reaches the database every minute keeps it awake all month. Nothing may do so while idle.
it('never reaches the database on an idle minute, with every production feature on',async()=>{
 const idle:PaidActivityStore={get:async()=>null,put:async()=>undefined},open=vi.fn(),fetcher=vi.fn(async()=>new Response('{}'));
 const production={...env,JOB_EXECUTION_BACKEND:'cloudflare',JOBS_CRON_SECRET:undefined,ENABLE_DOCUMENTS:'true',JOB_ENVIRONMENT:'LIVE',JOB_OPERATOR_BUDGET_KEY:'live-idle-check',JOB_DATABASE_URL:'postgresql://perplex_jobs:x@example.test/perplex?sslmode=verify-full'};
 for(let minute=1;minute<60;minute++)await runCloudflareMaintenance(production,Date.UTC(2026,10,2,10,minute),fetcher,
  async force=>{expect(await shouldRunPaidTick(idle,'live-idle-check',force)).toBe(false);if(force)open();},()=>documentsActive(idle));
 expect(fetcher).not.toHaveBeenCalled();expect(open).not.toHaveBeenCalled();
});
it('sweeps documents hourly, and every minute only while an upload is recent',async()=>{
 const paths:string[]=[],fetcher=vi.fn(async(request:Request)=>{paths.push(new URL(request.url).pathname);expect(request.headers.get('authorization')).toBe('Bearer '+(request.url.endsWith('jobs-dispatch')?env.JOBS_CRON_SECRET:env.CRON_SECRET));return new Response('{}');});
 const on={...env,ENABLE_DOCUMENTS:'true'},quiet=Date.UTC(2026,10,2,10,1),hour=Date.UTC(2026,10,2,11,0);
 const run=async(e:typeof on,at:number,active?:()=>Promise<boolean>)=>{paths.length=0;await runCloudflareMaintenance(e,at,fetcher,undefined,active);return [...paths];};
 expect(await run(on,quiet,async()=>false)).toEqual(['/api/internal/jobs-dispatch']);
 expect(await run(on,quiet)).toEqual(['/api/internal/jobs-dispatch']);
 expect(await run(on,quiet,async()=>true)).toEqual(['/api/internal/jobs-dispatch','/api/internal/documents']);
 expect(await run(on,hour,async()=>false)).toEqual(['/api/internal/jobs-dispatch','/api/internal/recovery','/api/internal/documents']);
 expect(await run({...on,ENABLE_DOCUMENTS:'false'},hour,async()=>true)).toEqual(['/api/internal/jobs-dispatch','/api/internal/recovery']);
});
it('leaves the hourly sweep as the backstop when the activity store fails',async()=>{
 const failing:PaidActivityStore={get:async()=>{throw new Error('KV down');},put:async()=>{throw new Error('KV down');}};
 expect(await documentsActive(failing)).toBe(false);expect(await documentsActive(undefined)).toBe(false);
 await expect(markDocumentsActivity(failing)).resolves.toBeUndefined();await expect(markDocumentsActivity(undefined)).resolves.toBeUndefined();
});
it('marks recent uploads for fifteen minutes and treats an expired marker as idle',async()=>{
 const values=new Map<string,string>(),ttls:number[]=[],store:PaidActivityStore={get:async k=>values.get(k)??null,put:async(k,v,o)=>{values.set(k,v);ttls.push(o.expirationTtl);}};
 await markDocumentsActivity(store);expect(await documentsActive(store)).toBe(true);expect(ttls).toEqual([900]);
 for(const k of values.keys())values.set(k,String(Date.now()-1));
 expect(await documentsActive(store)).toBe(false);
});
