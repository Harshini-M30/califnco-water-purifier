// Small, themed UI kit used across every screen.
import { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../context/ThemeContext';
import { radius, statusColor } from '../constants/theme';
import { titleCase } from '../lib/format';

export function Screen({ children, style }) {
  const { colors } = useTheme();
  return <View style={[{ flex: 1, backgroundColor: colors.background }, style]}>{children}</View>;
}

export function AppText({ children, style, muted, variant = 'body', numberOfLines }) {
  const { colors } = useTheme();
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[styles[variant], { color: muted ? colors.textMuted : colors.text }, style]}
    >
      {children}
    </Text>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const bg = { primary: colors.primary, accent: colors.accent, danger: colors.danger, success: colors.success, ghost: 'transparent', outline: 'transparent' }[variant];
  const fg = variant === 'ghost' || variant === 'outline' ? colors.primary : '#fff';
  const animate = (to) => Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPressIn={() => animate(0.97)}
        onPressOut={() => animate(1)}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          onPress?.();
        }}
        disabled={disabled || loading}
        style={[
          styles.button,
          small && styles.buttonSmall,
          { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
          variant === 'outline' && { borderWidth: 1.5, borderColor: colors.primary },
        ]}
      >
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <View style={styles.row}>
            {icon && <Ionicons name={icon} size={small ? 16 : 18} color={fg} style={{ marginRight: 8 }} />}
            <Text style={[styles.buttonText, small && { fontSize: 13 }, { color: fg }]}>{title}</Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function Input({ label, icon, style, ...props }) {
  const { colors } = useTheme();
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label && <AppText variant="label" muted style={{ marginBottom: 6 }}>{label}</AppText>}
      <View style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {icon && <Ionicons name={icon} size={18} color={colors.textMuted} style={{ marginRight: 10 }} />}
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={{ flex: 1, color: colors.text, fontSize: 15, paddingVertical: 12 }}
          {...props}
        />
      </View>
    </View>
  );
}

export function Card({ children, style, onPress }) {
  const { colors } = useTheme();
  const Comp = onPress ? Pressable : View;
  return (
    <Comp
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}
    >
      {children}
    </Comp>
  );
}

export function Badge({ status, label }) {
  const c = statusColor(status);
  return (
    <View style={[styles.badge, { backgroundColor: c + '22' }]}>
      <Text style={{ color: c, fontSize: 12, fontWeight: '700' }}>{label || titleCase(status)}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border },
      ]}
    >
      <Text style={{ color: active ? '#fff' : colors.text, fontWeight: '600', fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

export function QtyStepper({ value, onChange, min = 1, step = 1 }) {
  const { colors } = useTheme();
  const btn = (icon, next, disabled) => (
    <Pressable
      disabled={disabled}
      onPress={() => onChange(next)}
      style={[styles.stepBtn, { backgroundColor: colors.surfaceAlt, opacity: disabled ? 0.4 : 1 }]}
    >
      <Ionicons name={icon} size={16} color={colors.primary} />
    </Pressable>
  );
  return (
    <View style={styles.row}>
      {btn(value <= min ? 'trash-outline' : 'remove', value <= min ? 0 : value - step)}
      <Text style={{ minWidth: 34, textAlign: 'center', fontWeight: '700', color: colors.text }}>{value}</Text>
      {btn('add', value + step)}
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
      <AppText variant="h3" style={{ marginTop: 16, textAlign: 'center' }}>{title}</AppText>
      {subtitle && <AppText muted style={{ marginTop: 6, textAlign: 'center' }}>{subtitle}</AppText>}
      {action && <View style={{ marginTop: 18 }}>{action}</View>}
    </View>
  );
}

export function Loader() {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { backgroundColor: colors.background }]}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** Fades and slides children in; used for list items and cards. */
export function FadeIn({ children, delay = 0, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 350, delay, useNativeDriver: true }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}
    >
      {children}
    </Animated.View>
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
  h1: { fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '800' },
  h3: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  label: { fontSize: 13, fontWeight: '600' },
  price: { fontSize: 18, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  buttonSmall: { height: 38, paddingHorizontal: 14, borderRadius: radius.sm },
  buttonText: { fontSize: 16, fontWeight: '700' },
  input: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, paddingHorizontal: 14 },
  card: { borderRadius: radius.lg, borderWidth: 1, padding: 16 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, borderWidth: 1, marginRight: 8 },
  stepBtn: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyIcon: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
});
