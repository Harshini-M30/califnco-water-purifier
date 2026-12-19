// Shared frame for sign in and sign up: the gradient header drifts and fades while
// a rounded sheet slides up over it on scroll.
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { gradients } from '../constants/theme';
import { useScreenScroll } from '../lib/scroll';
import { LogoMark } from './Brand';
import { AppText, FadeIn, FocusedStatusBar, KeyboardView } from './ui';

const HERO = 200; // below the status bar

export default function AuthScreen({ title, subtitle, onBack, children }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { scrollY, onScroll } = useScreenScroll({ hideTabs: false });
  const fade = scrollY.interpolate({ inputRange: [0, 120], outputRange: [1, 0], extrapolate: 'clamp' });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <FocusedStatusBar style="light" />
      <LinearGradient colors={gradients.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { height: insets.top + HERO + 40 }]}>
        <View style={styles.circleA} />
        <View style={styles.circleB} />
        <Animated.View
          style={{
            paddingTop: insets.top + 20,
            opacity: fade,
            transform: [{ translateY: scrollY.interpolate({ inputRange: [0, 200], outputRange: [0, -70], extrapolate: 'clamp' }) }],
          }}
        >
          <View style={styles.brandRow}>
            <LogoMark size={40} />
            <View style={{ marginLeft: 10 }}>
              <AppText style={{ color: '#fff', fontWeight: '800', fontSize: 18, letterSpacing: 1 }}>CALIFNCO</AppText>
              <AppText style={{ color: 'rgba(255,255,255,0.7)', letterSpacing: 1.5, fontSize: 10.5, lineHeight: 14 }}>WATER PURIFIERS</AppText>
            </View>
          </View>
          <AppText variant="h1" style={{ color: '#fff', marginTop: 26 }}>{title}</AppText>
          <AppText style={{ color: 'rgba(255,255,255,0.8)', marginTop: 4 }}>{subtitle}</AppText>
        </Animated.View>
      </LinearGradient>

      <KeyboardView>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ marginTop: insets.top }}
          contentContainerStyle={{ flexGrow: 1, paddingTop: HERO }}
        >
          <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + 28 }]}>
            <FadeIn>{children}</FadeIn>
          </View>
        </Animated.ScrollView>
      </KeyboardView>

      {onBack && (
        <Animated.View style={[styles.back, { top: insets.top + 20, opacity: fade }]}>
          <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Go back" style={styles.backBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 24, overflow: 'hidden' },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  sheet: { flexGrow: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 28 },
  back: { position: 'absolute', right: 24 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' },
  circleA: { position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.06)', top: -80, right: -90 },
  circleB: { position: 'absolute', width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(20,184,166,0.18)', bottom: -60, right: 40 },
});
