import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {EventEmitter} from 'node:events';
const mocks=vi.hoisted(()=>({pool:vi.fn(),auth:vi.fn(),instances:[] as EventEmitter[]}));
vi.mock('server-only',()=>({}));
vi.mock('pg',()=>({Pool:class extends EventEmitter{
 constructor(options:unknown){super();mocks.pool(options);mocks.instances.push(this);}
}}));
vi.mock('drizzle-orm/node-postgres',()=>({drizzle:(pool:unknown)=>({pool})}));
vi.mock('@/lib/env',()=>({getServerEnv:()=>({DATABASE_URL:'postgresql://localhost/lifetime'})}));
vi.mock('@/lib/auth-factory',()=>({createAuth:()=>{const auth={};mocks.auth(auth);return auth;}}));
beforeEach(()=>{vi.resetModules();vi.clearAllMocks();mocks.instances.length=0;});
afterEach(()=>{vi.unstubAllEnvs();vi.restoreAllMocks();});
const context=vi.hoisted(()=>({current:undefined as object|undefined}));
vi.mock('@opennextjs/cloudflare',()=>({getCloudflareContext:()=>{if(!context.current)throw new Error('no request');return context.current;}}));
it('keeps database and auth instances separate between Workers requests',async()=>{
 vi.stubEnv('DEPLOYMENT_PLATFORM','cloudflare');context.current=undefined;
 const {getDb}=await import('@/db'),{getAuth}=await import('@/lib/auth');
 expect(getDb()).not.toBe(getDb());expect(getAuth()).not.toBe(getAuth());
 expect(mocks.pool.mock.calls.length).toBeGreaterThan(1);
 context.current={env:{}};const first=getDb();
 context.current={env:{}};expect(getDb()).not.toBe(first);
});
it('shares one pool within a Workers request and reuses its connections',async()=>{
 vi.stubEnv('DEPLOYMENT_PLATFORM','cloudflare');context.current={env:{}};
 const {getDb}=await import('@/db');
 expect(getDb()).toBe(getDb());
 expect(mocks.pool).toHaveBeenCalledTimes(1);
 expect(mocks.pool.mock.calls[0][0]).not.toHaveProperty('maxUses');
});
it('preserves the existing Node production singleton behavior',async()=>{
 vi.stubEnv('DEPLOYMENT_PLATFORM','vercel');vi.stubEnv('NODE_ENV','production');
 const {getDb}=await import('@/db'),{getAuth}=await import('@/lib/auth');
 expect(getDb()).toBe(getDb());expect(getAuth()).toBe(getAuth());
 expect(mocks.pool).toHaveBeenCalledTimes(1);expect(mocks.auth).toHaveBeenCalledTimes(1);
});

it('ignores only the known late close of an already removed Workers connection',async()=>{
 vi.stubEnv('DEPLOYMENT_PLATFORM','cloudflare');
 const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 const {getDb}=await import('@/db');getDb();
 const pool=mocks.instances[0],removed={},active={};
 pool.emit('remove',removed);
 pool.emit('error',new Error('This socket has been closed.'),removed);
 expect(log).not.toHaveBeenCalled();
 pool.emit('error',new Error('This socket has been closed.'),active);
 pool.emit('error',new Error('Different failure'),removed);
 expect(log).toHaveBeenCalledTimes(2);
 expect(log.mock.calls.flat().join('')).not.toContain('Different failure');
});
