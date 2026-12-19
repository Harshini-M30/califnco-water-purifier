// Docked tab bar: sits above the phone's own navigation buttons (safe-area inset),
// has a sliding highlight, and hides while the user scrolls down.
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { fonts, shadow } from '../constants/theme';
import { nativeDriver, setTabBarHidden, tabBarHidden } from '../lib/scroll';

export const TAB_BAR_HEIGHT = 64;
const PILL = 56;

/** Bottom space a tab screen must leave free so nothing hides behind the bar. */
export const useTabBarSpace = () => TAB_BAR_HEIGHT + useSafeAreaInsets().bottom;

function TabItem({ options, focused, onPress, onLongPress }) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: focused ? 1 : 0, useNativeDriver: nativeDriver, speed: 18, bounciness: 8 }).start();
  }, [focused, v]);
  const color = focused ? colors.primary : colors.textMuted;
  const iconColor = focused ? '#fff' : colors.textMuted;
  const badge = options.tabBarBadge;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={options.title}
      style={styles.item}
    >
      <Animated.View style={[styles.iconBox, { transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }]}>
        <Ionicons name={focused ? options.tabIcon : `${options.tabIcon}-outline`} size={21} color={iconColor} />
        {!!badge && (
          <View style={[styles.badge, { backgroundColor: colors.danger, borderColor: colors.surface }]}>
            <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
      </Animated.View>
      <Text numberOfLines={1} style={{ color, fontSize: 11, fontFamily: focused ? fonts.bold : fonts.medium }}>{options.title}</Text>
    </Pressable>
  );
}

export default function TabBar({ state, descriptors, emitter, navigateToTab }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const tabW = width / state.routes.length;
  const height = TAB_BAR_HEIGHT + insets.bottom;
  const x = useRef(new Animated.Value(state.index * tabW)).current;

  useEffect(() => {
    setTabBarHidden(false);
    Animated.spring(x, { toValue: state.index * tabW, useNativeDriver: nativeDriver, speed: 16, bounciness: 6 }).start();
  }, [state.index, tabW, x]);

  return (
    <Animated.View
      style={[
        styles.bar,
        { height, paddingBottom: insets.bottom, backgroundColor: colors.surface, borderColor: colors.border, ...shadow(colors.shadow, 4) },
        { transform: [{ translateY: tabBarHidden.interpolate({ inputRange: [0, 1], outputRange: [0, height + 8] }) }] },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.pill, { left: (tabW - PILL) / 2, backgroundColor: colors.primary, transform: [{ translateX: x }] }]}
      />
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        return (
          <TabItem
            key={route.key}
            options={descriptors[route.key].options}
            focused={focused}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !event.defaultPrevented) {
                Haptics.selectionAsync().catch(() => {});
                navigateToTab(route.key);
              }
            }}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          />
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: StyleSheet.hairlineWidth, borderBottomWidth: 0 },
  item: { flex: 1, height: TAB_BAR_HEIGHT, alignItems: 'center', justifyContent: 'center', gap: 2 },
  iconBox: { width: PILL, height: 32, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 7, width: PILL, height: 32, borderRadius: 16 },
  badge: { position: 'absolute', top: -2, right: 8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontSize: 9.5, lineHeight: 12, fontFamily: fonts.bold },
});
