import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import AuthScreen from '../../components/AuthScreen';
import { AppText, Button, FadeIn, Input, PressScale } from '../../components/ui';
import { radius } from '../../constants/theme';

const ROLES = [
  { key: 'customer', title: 'Customer', icon: 'person', hint: 'Shop for your home or office, track orders and book service.', cta: 'Create account' },
  { key: 'dealer', title: 'Dealer', icon: 'storefront', hint: 'Buy in bulk at wholesale prices. We review every application.', cta: 'Apply as dealer' },
  { key: 'admin', title: 'Admin', icon: 'shield-checkmark', hint: 'For Califnco staff. You need the private admin access code.', cta: 'Create admin account' },
];
const EMPTY = { name: '', email: '', phone: '', password: '', businessName: '', gstin: '', city: '', referredBy: '', accessCode: '' };
const minPassword = (role) => (role === 'admin' ? 8 : 6);

function validate(f, role) {
  const e = {};
  if (!f.name.trim()) e.name = 'Enter your full name';
  if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email';
  if (!/^[6-9]\d{9}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit mobile number';
  if (f.password.length < minPassword(role)) e.password = `Use at least ${minPassword(role)} characters`;
  if (role === 'dealer' && !f.businessName.trim()) e.businessName = 'Enter your business name';
  if (role === 'dealer' && !f.city.trim()) e.city = 'Enter your city';
  if (role === 'admin' && !f.accessCode.trim()) e.accessCode = 'Enter the admin access code';
  return e;
}

export default function Register() {
  const { register } = useAuth();
  const { colors } = useTheme();
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const active = ROLES.find((r) => r.key === role);

  const field = (k) => ({
    value: form[k],
    error: errors[k],
    onChangeText: (v) => {
      setForm((f) => ({ ...f, [k]: v }));
      if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
    },
  });

  const onSubmit = async () => {
    const found = validate(form, role);
    if (Object.keys(found).length) return setErrors({ ...found, form: 'Please fix the highlighted fields.' });
    setErrors({});
    setBusy(true);
    try {
      await register({ ...form, role });
      router.replace('/');
    } catch (e) {
      const known = { 'auth/email-already-in-use': 'This email is already registered. Sign in instead.', 'auth/network-request-failed': 'No internet connection.' }[e.code];
      setErrors({ form: known || (e.code ? 'Could not create your account. Please try again.' : e.message) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen title="Create account" subtitle="Join Califnco in under a minute." onBack={() => (router.canGoBack() ? router.back() : router.replace('/login'))}>
      <AppText variant="label" style={{ marginBottom: 10 }}>I am a</AppText>
      <View style={styles.roles}>
        {ROLES.map((r) => {
          const on = role === r.key;
          return (
            <PressScale
              key={r.key}
              haptic
              to={0.94}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={r.title}
              onPress={() => { setRole(r.key); setErrors({}); }}
              style={[styles.role, { borderColor: on ? colors.primary : colors.border, backgroundColor: on ? colors.primarySoft : colors.surface }]}
            >
              <View style={[styles.roleIcon, { backgroundColor: on ? colors.primary : colors.surfaceAlt }]}>
                <Ionicons name={on ? r.icon : `${r.icon}-outline`} size={21} color={on ? '#fff' : colors.textMuted} />
              </View>
              <AppText variant="label" numberOfLines={1} style={{ marginTop: 8, color: on ? colors.primary : colors.text }}>{r.title}</AppText>
            </PressScale>
          );
        })}
      </View>
      <FadeIn key={`hint-${role}`} from="right">
        <AppText variant="small" muted style={{ marginTop: 12, marginBottom: 20, minHeight: 36 }}>{active.hint}</AppText>
      </FadeIn>

      <Input label="Full name" icon="person-outline" {...field('name')} autoComplete="name" placeholder="Your name" />
      <Input label="Email" icon="mail-outline" {...field('email')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
      <Input label="Mobile number" icon="call-outline" {...field('phone')} keyboardType="phone-pad" autoComplete="tel" placeholder="10-digit mobile" maxLength={10} />
      <Input label="Password" icon="lock-closed-outline" {...field('password')} secureTextEntry autoComplete="new-password" placeholder={`At least ${minPassword(role)} characters`} />

      <FadeIn key={role} from="right">
        {role === 'dealer' && (
          <>
            <Input label="Business name" icon="business-outline" {...field('businessName')} placeholder="Aqua Traders" />
            <Input label="City" icon="location-outline" {...field('city')} placeholder="Chennai" />
            <Input label="GSTIN (optional)" icon="document-text-outline" {...field('gstin')} autoCapitalize="characters" maxLength={15} placeholder="33ABCDE1234F1Z5" />
          </>
        )}
        {role === 'customer' && (
          <Input label="Referral code (optional)" icon="gift-outline" {...field('referredBy')} autoCapitalize="characters" placeholder="Get ₹100 off your first order" />
        )}
        {role === 'admin' && (
          <Input label="Admin access code" icon="key-outline" {...field('accessCode')} autoCapitalize="characters" autoCorrect={false} placeholder="CAL-XXXXXXXXXXXX" />
        )}
      </FadeIn>

      {!!errors.form && (
        <View accessibilityLiveRegion="polite" style={[styles.formError, { backgroundColor: colors.danger + '18' }]}>
          <Ionicons name="alert-circle" size={18} color={colors.danger} />
          <AppText variant="small" style={{ color: colors.danger, flex: 1, marginLeft: 8 }}>{errors.form}</AppText>
        </View>
      )}
      <Button title={active.cta} iconRight="arrow-forward" onPress={onSubmit} loading={busy} style={{ marginTop: 4 }} />
      <AppText muted accessibilityRole="button" onPress={() => router.replace('/login')} style={{ textAlign: 'center', paddingVertical: 12, marginTop: 8 }}>
        Already have an account? <AppText variant="label" style={{ color: colors.primary }}>Sign in</AppText>
      </AppText>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  roles: { flexDirection: 'row', gap: 10 },
  role: { flex: 1, borderWidth: 1.5, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 6, alignItems: 'center' },
  roleIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  formError: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.sm, padding: 12, marginBottom: 12 },
});
