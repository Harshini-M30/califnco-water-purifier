import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import AuthScreen from '../../components/AuthScreen';
import { AppText, Button, Input } from '../../components/ui';

const friendlyError = (code = '') =>
  ({
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'Please enter a valid email.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
    'auth/network-request-failed': 'No internet connection.',
  })[code] || 'Could not sign in. Please try again.';

export default function Login() {
  const { login, resetPassword } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onLogin = async () => {
    const next = { email: !email.trim() && 'Enter your email', password: !password && 'Enter your password' };
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    try {
      await login(email, password);
    } catch (e) {
      setErrors({ [e.code === 'auth/invalid-email' ? 'email' : 'password']: friendlyError(e.code) });
    } finally {
      setBusy(false);
    }
  };

  const onForgot = async () => {
    if (!email.trim()) return setErrors({ email: 'Enter your email first, then tap Forgot password' });
    try {
      await resetPassword(email);
      Alert.alert('Check your inbox', `If ${email.trim()} has an account, a password reset link is on its way.`);
    } catch (e) {
      setErrors({ email: friendlyError(e.code) });
    }
  };

  const line = <View style={{ flex: 1, height: 1, backgroundColor: colors.border }} />;
  return (
    <AuthScreen title="Welcome back" subtitle="For customers, dealers and admins.">
      <Input label="Email" icon="mail-outline" value={email} onChangeText={setEmail} error={errors.email} autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="you@example.com" />
      <Input label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} error={errors.password} secureTextEntry autoComplete="current-password" placeholder="Your password" onSubmitEditing={onLogin} returnKeyType="go" style={{ marginBottom: 4 }} />
      <AppText onPress={onForgot} accessibilityRole="button" variant="label" style={{ color: colors.primary, alignSelf: 'flex-end', paddingVertical: 10, marginBottom: 14 }}>
        Forgot password?
      </AppText>
      <Button title="Sign in" iconRight="arrow-forward" onPress={onLogin} loading={busy} />
      <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 24 }}>
        {line}
        <AppText variant="small" muted style={{ marginHorizontal: 12 }}>New to Califnco?</AppText>
        {line}
      </View>
      <Button title="Create an account" variant="outline" onPress={() => router.push('/register')} />
    </AuthScreen>
  );
}
