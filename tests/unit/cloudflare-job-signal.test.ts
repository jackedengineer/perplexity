import {afterEach,expect,it,vi} from 'vitest';
const context=vi.hoisted(()=>({env:{} as Record<string,unknown>}));
vi.mock('server-only',()=>({}));
vi.mock('@opennextjs/cloudflare',()=>({getCloudflareContext:()=>({env:context.env})}));
import {signalCloudflareJob} from '@/server/jobs/cloudflare-wake';
afterEach(()=>{vi.unstubAllEnvs();vi.restoreAllMocks();context.env={};});
it('sends a content-free, briefly delayed wake-up to the job queue',async()=>{
 vi.stubEnv('JOB_EXECUTION_BACKEND','cloudflare');
 const send=vi.fn(async()=>{});context.env={JOB_QUEUE:{send}};
 await signalCloudflareJob();
 expect(send).toHaveBeenCalledExactlyOnceWith({kind:'job-admitted'},{delaySeconds:2});
});
it('does nothing without the binding or on another backend',async()=>{
 vi.stubEnv('JOB_EXECUTION_BACKEND','cloudflare');await expect(signalCloudflareJob()).resolves.toBeUndefined();
 vi.stubEnv('JOB_EXECUTION_BACKEND','trigger');const send=vi.fn(async()=>{});context.env={JOB_QUEUE:{send}};
 await signalCloudflareJob();expect(send).not.toHaveBeenCalled();
});
it('never fails admission when the queue is unavailable: the cron still claims the job',async()=>{
 vi.stubEnv('JOB_EXECUTION_BACKEND','cloudflare');
 const warn=vi.spyOn(console,'warn').mockImplementation(()=>{});
 context.env={JOB_QUEUE:{send:async()=>{throw new Error('queue down');}}};
 await expect(signalCloudflareJob()).resolves.toBeUndefined();
 expect(warn.mock.calls.flat().join('')).toContain('jobs.queue_signal');
});
