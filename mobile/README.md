# Prism mobile app (Expo)

The iOS and Android client for the web app in the parent folder. It has no backend of its own: every
screen calls the web app's existing JSON API, and the design tokens in `src/theme/tokens.ts` mirror
`src/app/tokens.css`.

## Run it

```bash
npm install
cp .env.example .env   # set EXPO_PUBLIC_API_URL to the web app's address
npx expo start
```

`EXPO_PUBLIC_DEMO=1` swaps the server for sample data, so the screens can be reviewed in a browser
(`npx expo start --web`) with no account.

## Sign-in

Google sign-in needs two things on the server:

- `MOBILE_APP_SCHEME=prismresearch` in its environment (this turns on `src/lib/auth-mobile.ts`).
- A development build or a release build of this app. Expo Go cannot register the `prismresearch://` link
  the sign-in returns to.

The app does not sell subscriptions. It shows the plan on the signed-in account.

## Layout

- `src/app` — screens (Expo Router)
- `src/features` — composer tray, answers, sheets
- `src/api` — typed calls to the web app, the answer stream, sample data
- `src/state` — session, models and usage
- `src/ui`, `src/theme` — base components and design tokens

## Android build

Builds run on Expo's build service, so no Android Studio is needed. The profiles are in `eas.json`
and all point at the production server.

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

- `preview` — an APK to install directly on a phone.
- `development` — an APK with the developer menu, for `npx expo start --dev-client`.
- `production` — an app bundle for Google Play.

The first build asks to create the project on your Expo account and to generate a signing key.
The package name is `dev.jacked.prismresearch`; it can't be changed after the app is on Google Play.
