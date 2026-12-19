// Themed UI kit used across every screen (Inter typography, soft shadows, subtle motion).
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from 'expo-router';
import { useTheme } from '../context/ThemeContext';
import { fontForWeight, fonts, gradients, radius, shadow, statusColor } from '../constants/theme';
import { titleCase } from '../lib/format';
import { nativeDriver } from '../lib/scroll';
import { LogoMark, Ripples } from './Brand';

/** Applies the Inter family that matches any fontWeight in the style. */
const withFont = (style) => {
  const flat = StyleSheet.flatten(style) || {};
  const { fontWeight, ...rest } = flat;
  return { ...rest, fontFamily: flat.fontFamily || fontForWeight(fontWeight || '400') };
};

export function Screen({ children, style }) {
  const { colors } = useTheme();
  return <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>{children}</View>;
}

/** Status bar icons for the focused screen only (tab screens stay mounted in the background). */
export function FocusedStatusBar({ style }) {
  return useIsFocused() ? <StatusBar style={style} /> : null;
}

/** Keeps the focused field above the keyboard on Android edge-to-edge and iOS. */
export function KeyboardView({ children }) {
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{children}</KeyboardAvoidingView>;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** Pressable that gently shrinks under the finger. */
export function PressScale({ children, style, to = 0.97, haptic, onPress, ...props }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = (v) => Animated.spring(scale, { toValue: v, useNativeDriver: nativeDriver, speed: 40, bounciness: 6 }).start();
  return (
    <AnimatedPressable
      accessibilityRole={onPress ? 'button' : undefined}
      {...props}
      onPressIn={() => animate(to)}
      onPressOut={() => animate(1)}
      onPress={(e) => {
        if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress?.(e);
      }}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

export function AppText({ children, style, muted, variant = 'body', numberOfLines, onPress, ...props }) {
  const { colors } = useTheme();
  return (
    <Text
      {...props}
      onPress={onPress}
      numberOfLines={numberOfLines}
      style={withFont([styles[variant], { color: muted ? colors.textMuted : colors.text }, style])}
    >
      {children}
    </Text>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, iconRight, style, small }) {
  const { colors, isDark } = useTheme();
  const bg = { primary: colors.primary, accent: colors.accent, danger: colors.danger, success: colors.success, dark: colors.primaryDark, soft: colors.primarySoft, ghost: 'transparent', outline: 'transparent', white: '#fff' }[variant];
  const fg = { ghost: colors.primary, outline: colors.primary, soft: colors.primary, white: '#0E5BD0' }[variant] || '#fff';
  const raised = ['primary', 'accent', 'success', 'danger', 'dark'].includes(variant) && !disabled && !isDark;
  const iconSize = small ? 16 : 19;

  return (
    <PressScale
      haptic
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
        raised && shadow(bg, 1.5),
        variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary },
        style,
      ]}
    >
      {variant === 'primary' && (
        <LinearGradient
          colors={gradients.button}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[StyleSheet.absoluteFill, { borderRadius: small ? radius.sm : radius.md }]}
        />
      )}
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={iconSize} color={fg} style={{ marginRight: 8 }} />}
          <Text numberOfLines={1} style={[styles.buttonText, small && { fontSize: 13.5 }, { color: fg }]}>{title}</Text>
          {iconRight && <Ionicons name={iconRight} size={iconSize} color={fg} style={{ marginLeft: 8 }} />}
        </View>
      )}
    </PressScale>
  );
}

export function Input({ label, icon, style, error, hint, secureTextEntry, multiline, onFocus, onBlur, ...props }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const [reveal, setReveal] = useState(false);
  const tint = error ? colors.danger : focused ? colors.primary : colors.border;
  return (
    <View style={[{ marginBottom: 16 }, style]}>
      {label && <AppText variant="label" style={{ marginBottom: 8 }}>{label}</AppText>}
      <View style={[styles.input, { backgroundColor: colors.surface, borderColor: tint }, multiline && { alignItems: 'flex-start' }]}>
        {icon && <Ionicons name={icon} size={19} color={error ? colors.danger : focused ? colors.primary : colors.textMuted} style={{ marginRight: 10, marginTop: multiline ? 15 : 0 }} />}
        <TextInput
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={label || props.placeholder}
          secureTextEntry={secureTextEntry && !reveal}
          multiline={multiline}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          style={[styles.inputText, { color: colors.text }, multiline && { minHeight: 84, textAlignVertical: 'top' }]}
          {...props}
        />
        {secureTextEntry && (
          <Pressable hitSlop={12} onPress={() => setReveal((r) => !r)} accessibilityRole="button" accessibilityLabel={reveal ? 'Hide password' : 'Show password'}>
            <Ionicons name={reveal ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        )}
      </View>
      {!!(error || hint) && (
        <AppText variant="small" style={{ marginTop: 6, color: error ? colors.danger : colors.textMuted }}>{error || hint}</AppText>
      )}
    </View>
  );
}

export function Card({ children, style, onPress }) {
  const { colors, isDark } = useTheme();
  const Comp = onPress ? PressScale : View;
  return (
    <Comp
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, !isDark && shadow(colors.shadow, 1), style]}
    >
      {children}
    </Comp>
  );
}

export function Badge({ status, label }) {
  const c = statusColor(status);
  return (
    <View style={[styles.badge, { backgroundColor: c + '1F' }]}>
      <View style={[styles.dot, { backgroundColor: c }]} />
      <Text style={{ color: c, fontSize: 11.5, fontFamily: fonts.bold, letterSpacing: 0.2 }}>{label || titleCase(status)}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, icon }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
        active && shadow(colors.primary, 1),
      ]}
    >
      {icon && <Ionicons name={icon} size={14} color={active ? '#fff' : colors.textMuted} style={{ marginRight: 6 }} />}
      <Text style={{ color: active ? '#fff' : colors.text, fontFamily: fonts.semibold, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function QtyStepper({ value, onChange, min = 1, step = 1 }) {
  const { colors } = useTheme();
  const btn = (icon, label, next) => (
    <PressScale haptic to={0.88} hitSlop={6} accessibilityLabel={label} onPress={() => onChange(next)} style={[styles.stepBtn, { backgroundColor: colors.primarySoft }]}>
      <Ionicons name={icon} size={17} color={colors.primary} />
    </PressScale>
  );
  return (
    <View style={styles.row}>
      {btn(value <= min ? 'trash-outline' : 'remove', value <= min ? 'Remove item' : 'Decrease quantity', value <= min ? 0 : value - step)}
      <Text style={{ minWidth: 38, textAlign: 'center', fontFamily: fonts.bold, color: colors.text, fontSize: 15 }}>{value}</Text>
      {btn('add', 'Increase quantity', value + step)}
    </View>
  );
}

export function EmptyState({ icon = 'water-outline', title, subtitle, action }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceAlt }]}>
        <Ionicons name={icon} size={40} color={colors.primary} />
      </View>
      <AppText variant="h3" style={{ marginTop: 18, textAlign: 'center' }}>{title}</AppText>
      {subtitle && <AppText muted style={{ marginTop: 6, textAlign: 'center' }}>{subtitle}</AppText>}
      {action && <View style={{ marginTop: 20 }}>{action}</View>}
    </View>
  );
}

/** Branded loading state: the logo bobs above spreading water rings. */
export function Loader({ label }) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 650, useNativeDriver: nativeDriver }),
        Animated.timing(v, { toValue: 0, duration: 650, useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <View accessibilityLabel="Loading" style={[styles.empty, { backgroundColor: colors.background }]}>
      <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
        <Ripples size={76} color={colors.primary} />
        <Animated.View style={[styles.loaderBadge, { backgroundColor: colors.primaryDark, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [3, -5] }) }] }]}>
          <LogoMark size={36} />
        </Animated.View>
      </View>
      {!!label && <AppText muted style={{ marginTop: 30 }}>{label}</AppText>}
    </View>
  );
}

/** Placeholder rows shaped like the list cards they stand in for. */
export function ListSkeleton({ rows = 4, height = 112 }) {
  return Array.from({ length: rows }, (_, i) => <Skeleton key={i} style={{ height, marginBottom: 12, borderRadius: radius.lg }} />);
}

/** Pulsing placeholder block shown while content loads. */
export function Skeleton({ style }) {
  const { colors } = useTheme();
  const v = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: nativeDriver }),
        Animated.timing(v, { toValue: 0.5, duration: 700, useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return <Animated.View style={[{ backgroundColor: colors.skeleton, borderRadius: radius.md, opacity: v }, style]} />;
}

/** Slides children into place as they mount. Lists mount rows while scrolling, so cards glide in as they appear. */
export function FadeIn({ children, delay = 0, style, from = 'bottom' }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, { toValue: 1, delay, useNativeDriver: nativeDriver, speed: 13, bounciness: 5 }).start();
  }, [v, delay]);
  const slide = v.interpolate({ inputRange: [0, 1], outputRange: [from === 'right' ? 48 : 28, 0] });
  return (
    <Animated.View
      style={[style, { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolate: 'clamp' }), transform: [from === 'right' ? { translateX: slide } : { translateY: slide }] }]}
    >
      {children}
    </Animated.View>
  );
}

export function SectionTitle({ title, action, onAction }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
      <AppText variant="h3">{title}</AppText>
      {action && (
        <AppText variant="label" style={{ color: colors.primary }} onPress={onAction}>{action}</AppText>
      )}
    </View>
  );
}

export function Row({ children, style }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Divider() {
  const { colors } = useTheme();
  return <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />;
}

const styles = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: '800', letterSpacing: -0.8, lineHeight: 34 },
  h2: { fontSize: 21, fontWeight: '800', letterSpacing: -0.4, lineHeight: 28 },
  h3: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2, lineHeight: 23 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 13.5, fontWeight: '600' },
  price: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  buttonSmall: { height: 44, paddingHorizontal: 16, borderRadius: radius.sm },
  buttonText: { fontSize: 16, fontFamily: fonts.bold, letterSpacing: 0.1 },
  input: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.md, paddingHorizontal: 14, minHeight: 54 },
  inputText: { flex: 1, minWidth: 0, fontSize: 15, paddingVertical: 14, fontFamily: fonts.medium },
  loaderBadge: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16 },
  badge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, minHeight: 40, borderRadius: radius.pill, borderWidth: 1, marginRight: 8 },
  stepBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
});
