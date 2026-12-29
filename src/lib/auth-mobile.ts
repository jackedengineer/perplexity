import { APIError, createAuthEndpoint, createAuthMiddleware } from "better-auth/api";
import * as z from "zod";

// Sign-in support for the native app (mobile/). Adapted from @better-auth/expo's server plugin
// (MIT) so the web server does not need Expo's packages. It is off unless MOBILE_APP_SCHEME is set.
//
// A native app cannot hold the browser's cookies, so Google sign-in runs in the system browser and
// the finished session comes back to the app on its own link scheme. Two pieces make that work:
//  1. /expo-authorization-proxy puts the sign-in state cookie in that browser, then sends it to Google.
//  2. After the callback, a redirect to the app's scheme carries the new session cookie as ?cookie=.
// Requests still pass the same-origin rule: the app sends this server's own origin, which a web page
// on another site cannot do.
export function mobileSignIn(scheme: string) {
  const authorizationProxy = createAuthEndpoint("/expo-authorization-proxy", {
    method: "GET",
    query: z.object({ authorizationURL: z.string(), oauthState: z.string().optional() }),
    metadata: { scope: "server" },
  }, async (ctx) => {
    const { authorizationURL, oauthState } = ctx.query;
    let url: URL | null = null;
    try { url = authorizationURL.includes("#") ? null : new URL(authorizationURL); } catch { url = null; }
    if (!url || url.protocol !== "https:" || url.origin === new URL(ctx.context.baseURL).origin) throw new APIError("BAD_REQUEST", { message: "Invalid authorizationURL" });
    if (oauthState) {
      const cookie = ctx.context.createAuthCookie("oauth_state", { maxAge: 600 });
      ctx.setCookie(cookie.name, oauthState, cookie.attributes);
      return ctx.redirect(authorizationURL);
    }
    const state = url.searchParams.get("state");
    if (!state) throw new APIError("BAD_REQUEST", { message: "Unexpected error" });
    const cookie = ctx.context.createAuthCookie("state", { maxAge: 300 });
    await ctx.setSignedCookie(cookie.name, state, ctx.context.secret, cookie.attributes);
    return ctx.redirect(authorizationURL);
  });
  return {
    id: "mobile-sign-in",
    hooks: { after: [{
      matcher: (context: { path?: string }) => !!context.path?.startsWith("/callback"),
      handler: createAuthMiddleware(async (ctx) => {
        const headers = ctx.context.responseHeaders, location = headers?.get("location");
        if (!location || !location.startsWith(`${scheme}://`) || !ctx.context.isTrustedOrigin(location)) return;
        const cookie = headers?.get("set-cookie");
        if (!cookie) return;
        const redirect = new URL(location);
        redirect.searchParams.set("cookie", cookie);
        ctx.setHeader("location", redirect.toString());
      }),
    }] },
    endpoints: { authorizationProxy },
  };
}
