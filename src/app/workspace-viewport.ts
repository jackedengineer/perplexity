import type { Viewport } from 'next';

// Match the workspace canvas in both themes, including Safari's keyboard and overscroll chrome.
export const workspaceViewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f2f3f5' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0c0e' },
  ],
};
