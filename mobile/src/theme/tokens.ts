// The Prism design values, shared with the web app's src/app/tokens.css. Change them in both places.
export const light = {
  page: '#f2f3f5', surface: '#e4e6eb', surfaceStrong: '#d5d9e0', raised: '#ffffff', wash: '#fafafb',
  codeFill: '#e7e9ed', line: '#dfe2e7', lineStrong: '#7a808b',
  text: '#0d0f12', textSoft: '#33373e', textMuted: '#5b616b',
  accent: '#ffd23f', accentPressed: '#f2c21f', onAccent: '#0d0f12', mark: '#ffe99a',
  danger: '#b3261e', dangerTint: '#f7e3e1', done: '#1b6539', scrim: 'rgba(13,15,18,0.4)',
  tray: '#0d0f12', onTray: '#ffffff', traySoft: '#a5abb5', trayRaised: '#1c1f24', trayRaisedStrong: '#272b32',
};
export type Palette = typeof light;
export const dark: Palette = {
  page: '#0b0c0e', surface: '#1e2127', surfaceStrong: '#2a2e36', raised: '#17191d', wash: '#121417',
  codeFill: '#1b1d22', line: '#24272d', lineStrong: '#7a808b',
  text: '#f2f3f5', textSoft: '#cdd1d8', textMuted: '#a0a6b1',
  accent: '#ffd23f', accentPressed: '#e6bb2e', onAccent: '#0d0f12', mark: '#5c4a12',
  danger: '#ff8a80', dangerTint: '#3a1f1d', done: '#7ad19a', scrim: 'rgba(0,0,0,0.6)',
  tray: '#f2f3f5', onTray: '#0d0f12', traySoft: '#565c66', trayRaised: '#e1e4e9', trayRaisedStrong: '#d5d9e0',
};
export const space = { hair: 2, tight: 4, small: 8, medium: 12, base: 16, page: 20, block: 24, section: 32, turn: 40 } as const;
export const radius = { mark: 6, control: 12, field: 16, bubble: 20, chip: 22, pill: 24, tray: 28, sheet: 30, round: 999 } as const;
export const size = { tap: 44, control: 48, header: 52, icon: 22, iconSmall: 18, trayEdge: 10, trayRow: 56, measure: 648, trayMax: 720 } as const;
export const font = {
  regular: 'Figtree_400Regular', medium: 'Figtree_500Medium', strong: 'Figtree_600SemiBold', bold: 'Figtree_700Bold',
  display: 'BricolageGrotesque_600SemiBold', code: 'GeistMono_400Regular',
} as const;
// [size, line height]
export const type = {
  display: [34, 36], title: [22, 28], lead: [20, 26], heading: [18, 24], body: [17, 26], bubble: [17, 24],
  row: [16, 22], ui: [15, 20], meta: [13, 18], code: [14, 21],
} as const;
export const motion = { press: 140, exit: 120, appear: 200, slide: 220, panel: 240, sheet: 320, sheetExit: 220, pressScale: 0.97 } as const;
