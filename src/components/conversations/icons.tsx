import type { CSSProperties } from "react";

// One weight and one cap for every icon: 1.75 on a 24 grid, round ends.
const paths = {
  star: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z",
  pin: "m9 3 6 0-1 6 4 4H6l4-4-1-6M12 13v8",
  thumbUp:"M7 10H3v11h4M7 20h11l3-10h-7l1-6-3-1-5 8v9",thumbDown:"M7 14H3V3h4M7 4h11l3 10h-7l1 6-3 1-5-8V4",
  copy: "M11.5 9h6a2.5 2.5 0 0 1 2.5 2.5v6a2.5 2.5 0 0 1-2.5 2.5h-6A2.5 2.5 0 0 1 9 17.5v-6A2.5 2.5 0 0 1 11.5 9ZM5 15V6.5A2.5 2.5 0 0 1 7.5 4H15",external: "M14 3h7v7M21 3 10 14M10 3H3v18h18v-7",
  plus: "M12 5v14M5 12h14", search: "m20 20-4-4M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0",
  panel: "M3.5 5h17v14h-17zM9.5 5v14", chevron: "m9 4.5 7.5 7.5L9 19.5", back: "M15 4.5 7.5 12l7.5 7.5", into: "M17 7 7 17M7 9v8h8", updown: "m8 9.5 4-4 4 4M8 14.5l4 4 4-4", down: "m6 9 6 6 6-6",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 3v6h-6", folder: "M3 7h7l2-3h9v15H3z", file: "M6 3h8l4 4v14H6zM14 3v4h4", upload: "M12 16V4M7 9l5-5 5 5M4 20h16", paperclip: "m20 11.5-8.4 8.4a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a1.7 1.7 0 0 1-2.5-2.5l7.9-7.9", trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  computer: "M3 4h18v13H3zM8 21h8M12 17v4M8 8v3M12 8v3", automation: "M12 3a9 9 0 1 0 9 9M12 7v5l3 2M19 2v6M16 5h6",
  artifact: "M3 5h18v14H3zM8 5v14M8 10h13", settings: "m12 3 9 5v8l-9 5-9-5V8zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  lock: "M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v3", arrow: "M12 19V5M5.5 11.5 12 5l6.5 6.5",
  microphone: "M9 4a3 3 0 0 1 6 0v8a3 3 0 0 1-6 0zM6 10v2a6 6 0 0 0 12 0v-2M12 18v4M9 22h6",
  close: "M6 6l12 12M18 6 6 18", more: "M5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M11.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M18 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0",
  menu: "M4 7h16M4 12h16M4 17h10", user: "M15.5 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M5 19.5c1.2-3.1 3.8-4.7 7-4.7s5.8 1.6 7 4.7",
  link: "m9 15 6-6M7 13l-2 2a4 4 0 0 0 6 6l3-3M10 6l3-3a4 4 0 0 1 6 6l-2 2", check: "m5 12.5 4.5 4.5L19 7.5",
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}><path d={paths[name]} /></svg>;
}
export function ResearchMark() {
  return <svg width="28" height="28" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 6h13a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-5l-7 5v-6a6 6 0 0 1-5-6v-4a6 6 0 0 1 4-6ZM11 12h8M11 17h5"/>
  </svg>;
}
