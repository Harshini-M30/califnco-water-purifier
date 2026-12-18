import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { AppText, Badge, Button, Card, Chip, Divider, Input, Row } from './ui';
import { titleCase } from '../lib/format';

export default function ProfileView() {
  const { colors, mode, setMode } = useTheme();
  const { profile, updateMyProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [busy, setBusy] = useState(false);
  if (!profile) return null;

  const save = async () => {
    if (!/^[6-9]\d{9}$/.test(phone)) return Alert.alert('Phone', 'Enter a valid 10-digit mobile number.');
    setBusy(true);
    try {
      await updateMyProfile({ name: name.trim(), phone });
      setEditing(false);
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setBusy(false);
    }
  };

  const shareReferral = () =>
    Share.share({
      message: `Get ₹100 off your first Califnco water purifier order! Sign up with my referral code ${profile.referralCode}.`,
    });

  const item = (icon, label, value) => (
    <Row style={{ paddingVertical: 6 }}>
      <Ionicons name={icon} size={18} color={colors.textMuted} />
      <AppText muted style={{ marginLeft: 10, width: 90 }}>{label}</AppText>
      <AppText style={{ flex: 1 }} numberOfLines={1}>{value || '—'}</AppText>
    </Row>
  );

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Card style={{ alignItems: 'center', paddingVertical: 22 }}>
        <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
          <AppText style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>{profile.name?.[0]?.toUpperCase()}</AppText>
        </View>
        <AppText variant="h2" style={{ marginTop: 10 }}>{profile.name}</AppText>
        <AppText muted>{profile.email}</AppText>
        <View style={{ marginTop: 8 }}>
          <Badge status={profile.role === 'dealer' ? 'approved' : 'placed'} label={profile.role === 'dealer' ? `Dealer · ${profile.businessName}` : titleCase(profile.role)} />
        </View>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <AppText variant="h3">Account details</AppText>
          <AppText variant="label" style={{ color: colors.primary }} onPress={() => setEditing((e) => !e)}>
            {editing ? 'Cancel' : 'Edit'}
          </AppText>
        </Row>
        {editing ? (
          <>
            <Input label="Name" value={name} onChangeText={setName} />
            <Input label="Mobile" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={10} />
            <Button title="Save" onPress={save} loading={busy} small />
          </>
        ) : (
          <>
            {item('call-outline', 'Mobile', profile.phone)}
            {item('location-outline', 'Address', profile.address ? `${profile.address.house}, ${profile.address.city}` : null)}
            {profile.role === 'dealer' && item('business-outline', 'GSTIN', profile.gstin)}
          </>
        )}
      </Card>

      {profile.role === 'customer' && (
        <LinearGradient colors={['#00B3A4', '#0B6BCB']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.referral}>
          <Row>
            <Ionicons name="gift" size={30} color="#fff" />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <AppText variant="h3" style={{ color: '#fff' }}>Refer & earn</AppText>
              <AppText variant="small" style={{ color: 'rgba(255,255,255,0.9)' }}>Friends get ₹100 off their first order.</AppText>
            </View>
          </Row>
          <Row style={{ marginTop: 14, justifyContent: 'space-between' }}>
            <View style={styles.code}>
              <AppText style={{ color: '#fff', fontWeight: '800', letterSpacing: 2, fontSize: 18 }}>{profile.referralCode}</AppText>
            </View>
            <Button title="Share" icon="share-social" small variant="outline" onPress={shareReferral} style={{ backgroundColor: '#fff', borderRadius: 8 }} />
          </Row>
        </LinearGradient>
      )}

      <Card style={{ marginTop: 12 }}>
        <AppText variant="h3" style={{ marginBottom: 10 }}>Appearance</AppText>
        <Row>
          {['system', 'light', 'dark'].map((m) => (
            <Chip key={m} label={titleCase(m)} active={mode === m} onPress={() => setMode(m)} />
          ))}
        </Row>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Row style={{ paddingVertical: 4 }}>
          <Ionicons name="notifications-outline" size={20} color={colors.text} />
          <AppText style={{ flex: 1, marginLeft: 12 }} onPress={() => router.push('/notifications')}>Notifications</AppText>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </Row>
        <Divider />
        <Row style={{ paddingVertical: 4 }}>
          <Ionicons name="help-circle-outline" size={20} color={colors.text} />
          <AppText style={{ flex: 1, marginLeft: 12 }}>Support: support@califnco.com</AppText>
        </Row>
      </Card>

      <Button title="Sign Out" icon="log-out-outline" variant="outline" style={{ marginTop: 18 }} onPress={logout} />
      <AppText variant="small" muted style={{ textAlign: 'center', marginTop: 14 }}>Califnco Water Purifiers · v1.0.0</AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  referral: { borderRadius: 18, padding: 16, marginTop: 12 },
  code: { borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.7)', borderStyle: 'dashed', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 6 },
});
