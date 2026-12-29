import type { Metadata, Viewport } from "next";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource/figtree/700.css";
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/geist-mono/400.css";
import "./globals.css";
import {QuestionIntentProvider} from "@/components/conversations/question-intent";

export const metadata: Metadata = {
  title: { default: "perplexity — Follow your curiosity", template: "%s · perplexity" },
  description: "A thoughtful place to ask questions, explore sources, and understand more.",
};

// The page canvas follows the device theme, so the browser chrome does too.
export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f3f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0e" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><a className="skip-link" href="#main">Skip to content</a><QuestionIntentProvider>{children}</QuestionIntentProvider></body></html>;
}
