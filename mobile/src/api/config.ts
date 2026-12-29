// Where the web app lives. Every request goes to its existing JSON API.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/u, '');
export const API_ORIGIN = /^https?:\/\/[^/]+/u.exec(API_URL)?.[0] ?? API_URL;
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
// Must match the server's MOBILE_APP_SCHEME and "scheme" in app.json.
export const APP_SCHEME = 'prismresearch';
export const deviceLocale = () => Intl.DateTimeFormat().resolvedOptions().locale || 'en';
