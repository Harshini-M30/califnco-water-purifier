// Coloured screen title that shrinks into a compact bar as the content scrolls under it.
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { fonts, roleGradient, shadow } from '../constants/theme';
import { FocusedStatusBar } from './ui';

const EXPANDED = 92;
const GAP = 16; // space between the header and the first card
const SHRINK = 34;

export const useLargeHeaderHeight = () => useSafeAreaInsets().top + EXPANDED + GAP;

export default function LargeHeader({ title, subtitle, scrollY, right }) {
  const { profile } = useAuth();
  const { top } = useSafeAreaInsets();
  const at = (outputRange, inputRange = [0, SHRINK]) => scrollY.interpolate({ inputRange, outputRange, extrapolate: 'clamp' });

  return (
    <Animated.View style={[styles.wrap, { height: top + EXPANDED, transform: [{ translateY: at([0, -SHRINK]) }] }, shadow('#0B2545', 2)]}>
      <FocusedStatusBar style="light" />
      <LinearGradient colors={roleGradient(profile?.role)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, styles.fill]}>
        <Animated.View style={[styles.circle, { transform: [{ scale: at([1, 1.4]) }] }]} />
      </LinearGradient>
      <Animated.Text
        numberOfLines={1}
        accessibilityRole="header"
        style={[styles.title, { top: top + 14, transformOrigin: 'left center', transform: [{ translateY: at([0, 24]) }, { scale: at([1, 0.72]) }] }]}
      >
        {title}
      </Animated.Text>
      {!!subtitle && (
        <Animated.Text numberOfLines={1} style={[styles.subtitle, { top: top + 52, opacity: at([1, 0], [0, SHRINK * 0.6]) }]}>
          {subtitle}
        </Animated.Text>
      )}
      {right && <Animated.View style={[styles.right, { top: top + 10, transform: [{ translateY: at([0, 28]) }] }]}><View>{right}</View></Animated.View>}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, backgroundColor: '#0B2545', borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  fill: { borderBottomLeftRadius: 24, borderBottomRightRadius: 24, overflow: 'hidden' },
  circle: { position: 'absolute', right: -50, top: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.07)' },
  title: { position: 'absolute', left: 16, right: 72, color: '#fff', fontSize: 28, lineHeight: 36, letterSpacing: -0.8, fontFamily: fonts.extrabold },
  subtitle: { position: 'absolute', left: 16, right: 72, color: 'rgba(255,255,255,0.82)', fontSize: 13.5, lineHeight: 18, fontFamily: fonts.regular },
  right: { position: 'absolute', right: 16 },
});
