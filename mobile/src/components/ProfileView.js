import { useState } from 'react';
import { Alert, Animated, Linking, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LargeHeader, { useLargeHeaderHeight } from './LargeHeader';
import { useTabBarSpace } from './TabBar';
import { useToast } from './Toast';
import { AppText, Button, Card, Divider, FadeIn, Input, KeyboardView, PressScale, Row, Screen } from './ui';
import { gradients, radius, space } from '../constants/theme';
import { useScreenScroll } from '../lib/scroll';
import { titleCase } from '../lib/format';

export default function ProfileView() {
  const { colors, mode, setMode } = useTheme();
  const { profile, updateMyProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({});
  const toast = useToast();
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll();
  if (!profile) return null;

  const signOut = () =>
    Alert.alert('Sign out?', 'You can sign back in any time.', [{ text: 'Stay signed in', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: logout }]);

  const save = async () => {
    const found = { name: !name.trim() && 'Enter your name', phone: !/^[6-9]\d{9}$/.test(phone) && 'Enter a valid 10-digit mobile number' };
    setError(found);
    if (found.name || found.phone) return;
    setBusy(true);
    try {
      await updateMyProfile({ name: name.trim(), phone });
      setEditing(false);
      toast({ text: 'Profile updated' });
    } catch {
      toast({ text: 'Could not save. Check your internet and try again.', error: true });
    } finally {
      setBusy(false);
    }
  };

  const shareReferral = () =>
    Share.share({
      message: `Get ₹100 off your first Califnco water purifier order! Sign up with my referral code ${profile.referralCode}.`,
    });

  const detail = (icon, label, value) => (
    <Row style={{ paddingVertical: 10 }}>
      <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={icon} size={18} color={colors.primary} /></View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <AppText variant="small" muted>{label}</AppText>
        <AppText variant="label" numberOfLines={2}>{value || 'Not added yet'}</AppText>
      </View>
    </Row>
  );
  const link = (icon, label, onPress) => (
    <PressScale onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
      <View style={[styles.rowIcon, { backgroundColor: colors.primarySoft }]}><Ionicons name={icon} size={18} color={colors.primary} /></View>
      <AppText variant="label" style={{ flex: 1, marginLeft: 12 }}>{label}</AppText>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </PressScale>
  );

  return (
    <Screen>
      <KeyboardView>
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 20, gap: space.gap }}
        >
          <FadeIn>
            <LinearGradient colors={gradients[profile.role === 'customer' ? 'hero' : profile.role]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
              <View style={styles.ring} />
              <View style={styles.avatar}>
                <AppText style={{ color: '#fff', fontSize: 26, lineHeight: 32, fontWeight: '800' }}>{profile.name?.[0]?.toUpperCase()}</AppText>
              </View>
              <View style={{ flex: 1, marginLeft: 16 }}>
                <AppText variant="h2" numberOfLines={1} style={{ color: '#fff' }}>{profile.name}</AppText>
                <AppText variant="small" numberOfLines={1} style={{ color: 'rgba(255,255,255,0.8)' }}>{profile.email}</AppText>
                <View style={styles.rolePill}>
                  <AppText variant="small" numberOfLines={1} style={{ color: '#fff', fontWeight: '700', fontSize: 12 }}>
                    {profile.role === 'dealer' ? `Dealer, ${profile.businessName}` : titleCase(profile.role)}
                  </AppText>
                </View>
              </View>
            </LinearGradient>
          </FadeIn>

          <FadeIn delay={60}>
            <Card>
              <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                <AppText variant="h3">Account details</AppText>
                <AppText variant="label" accessibilityRole="button" style={{ color: colors.primary, paddingVertical: 8, paddingLeft: 16 }} onPress={() => { setEditing((e) => !e); setError({}); }}>
                  {editing ? 'Cancel' : 'Edit'}
                </AppText>
              </Row>
              {editing ? (
                <>
                  <Input label="Name" icon="person-outline" value={name} onChangeText={setName} error={error.name} />
                  <Input label="Mobile" icon="call-outline" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} error={error.phone} />
                  <Button title="Save changes" onPress={save} loading={busy} />
                </>
              ) : (
                <>
                  {detail('call-outline', 'Mobile', profile.phone)}
                  {profile.role !== 'admin' && detail('location-outline', 'Delivery address', profile.address ? [profile.address.house, profile.address.city].filter(Boolean).join(', ') : 'Saved when you place an order')}
                </>
              )}
            </Card>
          </FadeIn>

          {profile.role === 'customer' && (
            <FadeIn delay={120}>
              <LinearGradient colors={gradients.offer2} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.referral}>
                <View style={styles.ring} />
                <Row>
                  <Ionicons name="gift" size={30} color="#fff" />
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <AppText variant="h3" style={{ color: '#fff' }}>Give friends ₹100</AppText>
                    <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)' }}>They save on their first order with your code.</AppText>
                  </View>
                </Row>
                <Row style={{ marginTop: 16, gap: 12 }}>
                  <View style={styles.code}>
                    <AppText style={{ color: '#fff', fontWeight: '800', letterSpacing: 2, fontSize: 17 }}>{profile.referralCode}</AppText>
                  </View>
                  <Button title="Share" icon="share-social" small variant="white" onPress={shareReferral} />
                </Row>
              </LinearGradient>
            </FadeIn>
          )}

          <FadeIn delay={160}>
            <Card>
              <AppText variant="h3" style={{ marginBottom: 12 }}>Appearance</AppText>
              <View style={[styles.segment, { backgroundColor: colors.surfaceAlt }]}>
                {[['system', 'phone-portrait-outline'], ['light', 'sunny-outline'], ['dark', 'moon-outline']].map(([m, icon]) => {
                  const on = mode === m;
                  return (
                    <PressScale key={m} haptic to={0.95} onPress={() => setMode(m)} accessibilityLabel={titleCase(m)} accessibilityState={{ selected: on }} style={[styles.segmentItem, on && { backgroundColor: colors.primary }]}>
                      <Ionicons name={icon} size={16} color={on ? '#fff' : colors.textMuted} />
                      <AppText variant="label" style={{ marginLeft: 6, fontSize: 13, color: on ? '#fff' : colors.textMuted }}>{titleCase(m)}</AppText>
                    </PressScale>
                  );
                })}
              </View>
            </Card>
          </FadeIn>

          <FadeIn delay={200}>
            <Card>
              {link('notifications-outline', 'Notifications', () => router.push('/notifications'))}
              <Divider />
              {link('mail-outline', 'Email support', () => Linking.openURL('mailto:support@califnco.com').catch(() => toast({ text: 'No email app found. Write to support@califnco.com', error: true })))}
            </Card>
          </FadeIn>

          <Button title="Sign out" icon="log-out-outline" variant="outline" style={{ marginTop: 8 }} onPress={signOut} />
          <AppText variant="small" muted style={{ textAlign: 'center', marginTop: 4 }}>Califnco Water Purifiers, version {Constants.expoConfig?.version}</AppText>
        </Animated.ScrollView>
      </KeyboardView>
      <LargeHeader title="Profile" subtitle="Your account and preferences" scrollY={scrollY} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', right: -60, top: -60, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.08)' },
  avatar: { width: 66, height: 66, borderRadius: 33, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)' },
  rolePill: { alignSelf: 'flex-start', maxWidth: '100%', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 4, marginTop: 8 },
  rowIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  referral: { borderRadius: radius.xl, padding: 20, overflow: 'hidden' },
  code: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', borderStyle: 'dashed', borderRadius: 12 },
  segment: { flexDirection: 'row', borderRadius: radius.md, padding: 4 },
  segmentItem: { flex: 1, height: 42, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
