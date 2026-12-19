// Scroll-driven motion shared by every tab screen: headers collapse and the tab bar
// slides away while scrolling down, then returns as soon as the user scrolls up.
import { useMemo, useRef } from 'react';
import { Animated, Platform } from 'react-native';

export const nativeDriver = Platform.OS !== 'web';
export const tabBarHidden = new Animated.Value(0); // 0 = visible, 1 = hidden
let hidden = false;

export function setTabBarHidden(next) {
  if (next === hidden) return;
  hidden = next;
  Animated.timing(tabBarHidden, { toValue: next ? 1 : 0, duration: 240, useNativeDriver: nativeDriver }).start();
}

export function useScreenScroll({ hideTabs = true, onOffset } = {}) {
  const scrollY = useRef(new Animated.Value(0)).current;
  const last = useRef(0);
  const offsetCb = useRef(onOffset);
  offsetCb.current = onOffset;

  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: nativeDriver,
        listener: ({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          const y = contentOffset.y;
          offsetCb.current?.(y);
          if (!hideTabs) return;
          const dy = y - last.current;
          if (Math.abs(dy) < 8) return;
          last.current = y;
          const scrollable = contentSize.height - layoutMeasurement.height > 160;
          setTabBarHidden(scrollable && y > 60 && dy > 0);
        },
      }),
    [scrollY, hideTabs],
  );
  return { scrollY, onScroll };
}
