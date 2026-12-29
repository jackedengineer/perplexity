import Svg, { Path, Rect } from 'react-native-svg';

// One weight and one cap for every icon: 1.75 on a 24 grid, round ends. Same shapes as the web app.
const paths = {
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
  pin: 'm9 3 6 0-1 6 4 4H6l4-4-1-6M12 13v8',
  thumbUp: 'M7 10H3v11h4M7 20h11l3-10h-7l1-6-3-1-5 8v9', thumbDown: 'M7 14H3V3h4M7 4h11l3 10h-7l1 6-3 1-5-8V4',
  copy: 'M11.5 9h6a2.5 2.5 0 0 1 2.5 2.5v6a2.5 2.5 0 0 1-2.5 2.5h-6A2.5 2.5 0 0 1 9 17.5v-6A2.5 2.5 0 0 1 11.5 9ZM5 15V6.5A2.5 2.5 0 0 1 7.5 4H15',
  plus: 'M12 5v14M5 12h14', search: 'm20 20-4-4M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
  back: 'M15 4.5 7.5 12l7.5 7.5', forward: 'm9 4.5 7.5 7.5L9 19.5', into: 'M17 7 7 17M7 9v8h8',
  updown: 'm8 9.5 4-4 4 4M8 14.5l4 4 4-4', down: 'm6 9 6 6 6-6',
  clock: 'M12 7v5l3 2M21 12a9 9 0 1 1-3-6.7M21 3v6h-6', folder: 'M3 7h7l2-3h9v15H3z', file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  paperclip: 'm20 11.5-8.4 8.4a5.2 5.2 0 0 1-7.4-7.4l8.6-8.6a3.5 3.5 0 0 1 5 5l-8.6 8.6a1.7 1.7 0 0 1-2.5-2.5l7.9-7.9',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  lock: 'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3M12 14v3', send: 'M12 19V5M5.5 11.5 12 5l6.5 6.5',
  latest: 'M12 5v14M5.5 12.5 12 19l6.5-6.5', close: 'M6 6l12 12M18 6 6 18',
  more: 'M5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M11.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M18 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0',
  threads: 'M4 7h16M4 12h16M4 17h10',
  user: 'M15.5 8.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M5 19.5c1.2-3.1 3.8-4.7 7-4.7s5.8 1.6 7 4.7',
  link: 'm9 15 6-6M7 13l-2 2a4 4 0 0 0 6 6l3-3M10 6l3-3a4 4 0 0 1 6 6l-2 2', check: 'm5 12.5 4.5 4.5L19 7.5',
  retry: 'M4 12a8 8 0 1 0 2.6-5.9M4 4.5V9h4.5', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  mark: 'M8.6 20.25V15.4C8.6 11.25 4.1 10.5 4.1 3.75M12 20.25V3.75M15.4 20.25V15.4c0-4.15 4.5-4.9 4.5-11.65',
  compose: 'M12 20h8M4 20l1-4L16 5l3 3L8 19z', alert: 'M12 8v5M12 16.5v.5M12 3 2.5 20h19z',
} as const;
export type IconName = keyof typeof paths | 'stop';

export function Icon({ name, size = 22, color }: { name: IconName; size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={name === 'more' ? 2.4 : 1.75} strokeLinecap="round" strokeLinejoin="round">
      {name === 'stop' ? <Rect x={7} y={7} width={10} height={10} rx={2.5} fill={color} stroke="none" /> : <Path d={paths[name]} />}
    </Svg>
  );
}
