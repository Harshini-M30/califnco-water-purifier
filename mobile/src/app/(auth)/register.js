import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import AuthHeader from '../../components/AuthHeader';
import { AppText, Button, Input, Screen } from '../../components/ui';
import { radius } from '../../constants/theme';

const ROLES = [
  { key: 'customer', title: 'Customer', icon: 'person-outline', hint: 'Buy for home or office' },
  { key: 'dealer', title: 'Dealer', icon: 'storefront-outline', hint: 'Wholesale prices, bulk orders' },
];

export default function Register() {
  const { register } = useAuth();
  const { colors } = useTheme();
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', businessName: '', gstin: '', city: '', referredBy: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const onSubmit = async () => {
    const { name, email, phone, password, businessName, city } = form;
    if (!name || !email || !password) return Alert.alert('Missing details', 'Name, email and password are required.');
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) return Alert.alert('Phone number', 'Enter a valid 10-digit mobile number.');
    if (password.length < 6) return Alert.alert('Password', 'Use at least 6 characters.');
    if (role === 'dealer' && (!businessName || !city)) return Alert.alert('Dealer details', 'Business name and city are required.');
    setBusy(true);
    try {
      await register({ ...form, phone: phone.replace(/\D/g, '').slice(-10), role });
      router.replace('/');
    } catch (e) {
      Alert.alert('Sign up failed', e.code === 'auth/email-already-in-use' ? 'This email is already registered.' : e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <AuthHeader title="Create account" subtitle="Join Califnco in under a minute." />
          <View style={{ padding: 24 }}>
            <AppText variant="label" muted style={{ marginBottom: 8 }}>I am a</AppText>
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 18 }}>
              {ROLES.map((r) => {
                const active = role === r.key;
                return (
                  <Pressable
                    key={r.key}
                    onPress={() => setRole(r.key)}
                    style={[styles.role, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.surfaceAlt : colors.surface }]}
                  >
                    <Ionicons name={r.icon} size={24} color={active ? colors.primary : colors.textMuted} />
                    <AppText variant="h3" style={{ marginTop: 6 }}>{r.title}</AppText>
                    <AppText variant="small" muted>{r.hint}</AppText>
                  </Pressable>
                );
              })}
            </View>

            <Input label="Full name" icon="person-outline" value={form.name} onChangeText={set('name')} placeholder="Your name" />
            <Input label="Email" icon="mail-outline" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
            <Input label="Mobile number" icon="call-outline" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="10-digit mobile" maxLength={10} />
            <Input label="Password" icon="lock-closed-outline" value={form.password} onChangeText={set('password')} secureTextEntry placeholder="Min. 6 characters" />

            {role === 'dealer' ? (
              <>
                <Input label="Business name" icon="business-outline" value={form.businessName} onChangeText={set('businessName')} placeholder="e.g. Aqua Traders" />
                <Input label="City" icon="location-outline" value={form.city} onChangeText={set('city')} placeholder="Chennai" />
                <Input label="GSTIN (optional)" icon="document-text-outline" value={form.gstin} onChangeText={set('gstin')} autoCapitalize="characters" placeholder="33ABCDE1234F1Z5" />
                <AppText variant="small" muted style={{ marginBottom: 16 }}>
                  Dealer accounts are reviewed by our team. You will be notified once approved.
                </AppText>
              </>
            ) : (
              <Input label="Referral code (optional)" icon="gift-outline" value={form.referredBy} onChangeText={set('referredBy')} autoCapitalize="characters" placeholder="Get ₹100 off your first order" />
            )}

            <Button title={role === 'dealer' ? 'Apply as Dealer' : 'Create Account'} onPress={onSubmit} loading={busy} />
            <AppText onPress={() => router.back()} variant="label" style={{ color: colors.primary, textAlign: 'center', marginTop: 20 }}>
              Already have an account? Sign in
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  role: { flex: 1, borderWidth: 1.5, borderRadius: radius.lg, padding: 14 },
});
