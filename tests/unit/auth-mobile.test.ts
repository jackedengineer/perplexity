import {describe,expect,it} from 'vitest';
import {mobileSignIn} from '../../src/lib/auth-mobile';
import {parseServerEnv} from '../../src/lib/env-schema';

describe('mobile sign-in plugin',()=>{
  const plugin=mobileSignIn('prismresearch');
  it('only rewrites redirects that leave an OAuth callback',()=>{
    const matcher=plugin.hooks.after[0].matcher;
    expect(matcher({path:'/callback/google'})).toBe(true);
    expect(matcher({path:'/sign-in/social'})).toBe(false);
    expect(matcher({})).toBe(false);
  });
  it('exposes the authorization proxy the native client calls',()=>{
    expect(plugin.endpoints.authorizationProxy.path).toBe('/expo-authorization-proxy');
  });
  it('accepts a link scheme and rejects anything that is not one',()=>{
    const base={NODE_ENV:'development',DATABASE_URL:'postgresql://user:password@localhost/perplex',BETTER_AUTH_URL:'http://localhost:3000',BETTER_AUTH_SECRET:'a'.repeat(40),GOOGLE_CLIENT_ID:'test.apps.googleusercontent.com',GOOGLE_CLIENT_SECRET:'test-secret'};
    expect(parseServerEnv(base).MOBILE_APP_SCHEME).toBeUndefined();
    expect(parseServerEnv({...base,MOBILE_APP_SCHEME:'prismresearch'}).MOBILE_APP_SCHEME).toBe('prismresearch');
    for(const bad of ['https://evil.example','Perplex','a','per plex','*']) expect(()=>parseServerEnv({...base,MOBILE_APP_SCHEME:bad})).toThrow();
  });
});
