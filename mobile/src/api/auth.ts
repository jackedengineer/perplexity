import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';
import { API_ORIGIN, API_URL, APP_SCHEME } from './config';

// The session cookie lives in the device's secure storage and is sent by hand on each request.
// The server only accepts changes that carry its own origin, so the app states it explicitly.
export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: { headers: { Origin: API_ORIGIN } },
  plugins: [expoClient({ scheme: APP_SCHEME, storagePrefix: 'perplex', cookiePrefix: 'perplex', storage: SecureStore })],
});
export const sessionCookie = () => authClient.getCookie();
export const signInWithGoogle = () => authClient.signIn.social({ provider: 'google', callbackURL: '/' });
export const signOut = () => authClient.signOut();
