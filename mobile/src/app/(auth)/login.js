import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { Link } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import AuthHeader from '../../components/AuthHeader';
import { AppText, Button, Input, Screen } from '../../components/ui';

const friendlyError = (code = '') =>
  ({
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'Please enter a valid email.',
    'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
    'auth/network-request-failed': 'No internet connection.',
  })[code] || 'Could not sign in. Please try again.';

export default function Login() {
  const { login, resetPassword } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const onLogin = async () => {
    if (!email || !password) return Alert.alert('Missing details', 'Enter your email and password.');
    setBusy(true);
    try {
      await login(email, password);
    } catch (e) {
      Alert.alert('Sign in failed', friendlyError(e.code));
    } finally {
      setBusy(false);
    }
  };

  const onForgot = async () => {
    if (!email) return Alert.alert('Reset password', 'Enter your email above first.');
    try {
      await resetPassword(email);
      Alert.alert('Check your inbox', 'We sent a password reset link to ' + email);
    } catch (e) {
      Alert.alert('Error', friendlyError(e.code));
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <AuthHeader title="Welcome back" subtitle="Pure water, delivered to your door." />
          <View style={{ padding: 24 }}>
            <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
            <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
            <AppText onPress={onForgot} variant="label" style={{ color: colors.primary, alignSelf: 'flex-end', marginBottom: 20 }}>
              Forgot password?
            </AppText>
            <Button title="Sign In" onPress={onLogin} loading={busy} />
            <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 24 }}>
              <AppText muted>New here? </AppText>
              <Link href="/register">
                <AppText variant="label" style={{ color: colors.primary }}>Create an account</AppText>
              </Link>
            </View>
            <AppText variant="small" muted style={{ textAlign: 'center', marginTop: 28 }}>
              Customers, dealers and admins all sign in here.
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
