import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { motion } from '@/theme';

// Everything a tap sets off decelerates, so it responds at once; sheets use a longer drawer curve.
export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const easeSheet = Easing.bezier(0.32, 0.72, 0, 1);

// Whether the person asked the system for less motion. Movement is then dropped and fades stay.
export function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) setReduce(value); });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => { live = false; subscription.remove(); };
  }, []);
  return reduce;
}

// Content that arrives fades in and settles a few points upward, once, when it mounts.
type AppearProps = Omit<ViewProps, 'style'> & { children: ReactNode; style?: StyleProp<ViewStyle>; rise?: number; delay?: number };
export function Appear({ children, style, rise = 8, delay = 0, ...rest }: AppearProps) {
  const reduce = useReduceMotion();
  const progress = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: motion.appear, delay, easing: easeOut, useNativeDriver: true }).start();
  }, [progress, delay]);
  return (
    <Animated.View {...rest} style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [reduce ? 0 : rise, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
