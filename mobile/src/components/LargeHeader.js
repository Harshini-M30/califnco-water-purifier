// Large screen title that shrinks into a compact bar as the content scrolls under it.
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { fonts } from '../constants/theme';

const EXPANDED = 88;
const SHRINK = 34;

export const useLargeHeaderHeight = () => useSafeAreaInsets().top + EXPANDED;

export default function LargeHeader({ title, subtitle, scrollY, right }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const at = (outputRange, inputRange = [0, SHRINK]) => scrollY.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  return (
    <Animated.View style={[styles.wrap, { height: top + EXPANDED, backgroundColor: colors.background, transform: [{ translateY: at([0, -SHRINK]) }] }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border, opacity: at([0, 1]) }]} />
      <Animated.Text
        numberOfLines={1}
        accessibilityRole="header"
        style={[styles.title, { top: top + 14, color: colors.text, transformOrigin: 'left center', transform: [{ translateY: at([0, 24]) }, { scale: at([1, 0.72]) }] }]}
      >
        {title}
      </Animated.Text>
      {!!subtitle && (
        <Animated.Text numberOfLines={1} style={[styles.subtitle, { top: top + 52, color: colors.textMuted, opacity: at([1, 0], [0, SHRINK * 0.6]) }]}>
          {subtitle}
        </Animated.Text>
      )}
      {right && <Animated.View style={[styles.right, { top: top + 10, transform: [{ translateY: at([0, 28]) }] }]}><View>{right}</View></Animated.View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 },
  title: { position: 'absolute', left: 16, right: 72, fontSize: 28, lineHeight: 36, letterSpacing: -0.8, fontFamily: fonts.extrabold },
  subtitle: { position: 'absolute', left: 16, right: 72, fontSize: 13.5, lineHeight: 18, fontFamily: fonts.regular },
  right: { position: 'absolute', right: 16 },
});
