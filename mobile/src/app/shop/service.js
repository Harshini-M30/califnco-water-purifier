import { useMemo, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import { useToast } from '../../components/Toast';
import { AppText, Badge, Button, Card, Chip, EmptyState, FadeIn, Input, KeyboardView, ListSkeleton, PressScale, Row, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useMyDocs } from '../../lib/hooks';
import { formatDate } from '../../lib/format';
import { gradients, radius, SERVICE_TYPES, space, TIME_SLOTS, tints } from '../../constants/theme';
import { useScreenScroll } from '../../lib/scroll';

const SERVICE_ICONS = { Installation: 'hammer', Repair: 'build', 'Filter Replacement': 'filter', 'AMC Service': 'calendar', 'Water Quality Test': 'flask' };

const SERVICE_TINTS = { Installation: tints.blue, Repair: tints.rose, 'Filter Replacement': tints.teal, 'AMC Service': tints.violet, 'Water Quality Test': tints.amber };

/** Local calendar date. toISOString() would give the previous day for early-morning IST bookings. */
const isoDay = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

const nextDays = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
  });

export default function Service() {
  const { colors, isDark } = useTheme();
  const { profile } = useAuth();
  const { data: bookings, loading } = useMyDocs('serviceBookings');
  const insets = useSafeAreaInsets();
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const toast = useToast();
  const { scrollY, onScroll } = useScreenScroll();
  const [error, setError] = useState('');
  const days = useMemo(nextDays, []);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    serviceType: SERVICE_TYPES[0],
    productName: '',
    date: days[0],
    slot: TIME_SLOTS[0],
    address: profile?.address ? `${profile.address.house}, ${profile.address.area}` : '',
    notes: '',
  });
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const book = (serviceType) => {
    setError('');
    setForm((f) => ({
      ...f,
      serviceType,
      address: f.address || (profile?.address ? `${profile.address.house}, ${profile.address.area}` : ''),
    }));
    setOpen(true);
  };

  const submit = async () => {
    if (!form.address.trim()) return setError('Enter the service address');
    setError('');
    setBusy(true);
    try {
      await api.bookService({ ...form, date: isoDay(form.date) });
      setOpen(false);
      toast({ text: 'Service booked. We will confirm your technician soon.' });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 16, flexGrow: 1 }}
      >
        <FadeIn>
          <LinearGradient colors={gradients.offer2} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.ring} />
            <AppText variant="h2" style={{ color: '#fff' }}>Doorstep service</AppText>
            <AppText style={{ color: 'rgba(255,255,255,0.85)', marginTop: 6, marginRight: 70 }}>A technician visits at the time you choose.</AppText>
            <Button title="Book a visit" variant="white" iconRight="arrow-forward" small style={{ marginTop: 18, alignSelf: 'flex-start' }} onPress={() => book(form.serviceType)} />
            <Ionicons name="construct" size={54} color="rgba(255,255,255,0.9)" style={{ position: 'absolute', right: 20, top: 24 }} />
          </LinearGradient>
        </FadeIn>

        <AppText variant="h3" style={{ marginTop: space.section, marginBottom: 14 }}>What do you need?</AppText>
        <FadeIn delay={80} style={styles.types}>
          {SERVICE_TYPES.map((t) => (
            <PressScale key={t} haptic to={0.94} onPress={() => book(t)} style={[styles.type, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.typeIcon, { backgroundColor: SERVICE_TINTS[t] + (isDark ? '3D' : '1A') }]}><Ionicons name={SERVICE_ICONS[t]} size={20} color={isDark ? '#fff' : SERVICE_TINTS[t]} /></View>
              <AppText variant="label" numberOfLines={2} style={{ flex: 1, marginLeft: 10, fontSize: 13, lineHeight: 18 }}>{t}</AppText>
            </PressScale>
          ))}
        </FadeIn>

        <AppText variant="h3" style={{ marginTop: space.section, marginBottom: 14 }}>My requests</AppText>
        {loading ? (
          <ListSkeleton rows={2} />
        ) : bookings.length === 0 ? (
          <EmptyState icon="calendar-outline" title="No requests yet" subtitle="Your booked visits and their status show here." />
        ) : (
          bookings.map((b, i) => (
            <FadeIn key={b.id} delay={Math.min(i, 6) * 50}>
              <Card style={{ marginBottom: space.gap }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <AppText variant="label">{b.serviceType}</AppText>
                  <Badge status={b.status} />
                </Row>
                {!!b.productName && <AppText variant="small" muted style={{ marginTop: 4 }}>{b.productName}</AppText>}
                <Row style={{ marginTop: 8 }}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                  <AppText variant="small" muted style={{ marginLeft: 6 }}>{b.date}, {b.slot}</AppText>
                </Row>
                {!!b.technician && (
                  <Row style={{ marginTop: 4 }}>
                    <Ionicons name="person-outline" size={14} color={colors.textMuted} />
                    <AppText variant="small" muted style={{ marginLeft: 6 }}>Technician: {b.technician}</AppText>
                  </Row>
                )}
                <AppText variant="small" muted style={{ marginTop: 4 }}>Requested {formatDate(b.createdAt)}</AppText>
              </Card>
            </FadeIn>
          ))
        )}
      </Animated.ScrollView>
      <LargeHeader title="Service" subtitle="Installation, repairs and maintenance" scrollY={scrollY} />

      <Modal visible={open} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent onRequestClose={() => setOpen(false)}>
        <KeyboardView>
        <View style={[styles.sheetWrap, { backgroundColor: colors.overlay }]}>
          <Pressable style={{ flex: 1, minHeight: insets.top + 24 }} onPress={() => setOpen(false)} accessibilityLabel="Close booking" />
          <View style={[styles.sheet, { backgroundColor: colors.background }]}>
            <View style={[styles.grabber, { backgroundColor: colors.border }]} />
            <Row style={{ justifyContent: 'space-between', marginBottom: 16, paddingHorizontal: space.gutter }}>
              <AppText variant="h2">Book a visit</AppText>
              <PressScale to={0.9} onPress={() => setOpen(false)} accessibilityLabel="Close" style={[styles.close, { backgroundColor: colors.surfaceAlt }]}>
                <Ionicons name="close" size={20} color={colors.text} />
              </PressScale>
            </Row>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.gutter, paddingBottom: 12 }}>
              <AppText variant="label" style={{ marginBottom: 10 }}>Service type</AppText>
              <View style={styles.wrap}>
                {SERVICE_TYPES.map((t) => (
                  <View key={t} style={{ marginBottom: 8 }}><Chip label={t} active={form.serviceType === t} onPress={() => set('serviceType')(t)} /></View>
                ))}
              </View>
              <Input label="Product / model (optional)" icon="water-outline" value={form.productName} onChangeText={set('productName')} placeholder="e.g. AquaPure RO+UV 8L" />
              <AppText variant="label" style={{ marginBottom: 10 }}>Preferred date</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 20, marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter }}>
                {days.map((d) => {
                  const active = d.toDateString() === form.date.toDateString();
                  return (
                    <Pressable
                      key={d.toISOString()}
                      onPress={() => set('date')(d)}
                      style={[styles.day, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}
                    >
                      <AppText variant="small" style={{ color: active ? '#fff' : colors.textMuted }}>{d.toLocaleDateString('en-IN', { weekday: 'short' })}</AppText>
                      <AppText variant="h3" style={{ color: active ? '#fff' : colors.text }}>{d.getDate()}</AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <AppText variant="label" style={{ marginBottom: 10 }}>Time slot</AppText>
              <View style={[styles.wrap, { marginBottom: 6 }]}>
                {TIME_SLOTS.map((s) => (
                  <View key={s} style={{ marginBottom: 8 }}><Chip label={s} active={form.slot === s} onPress={() => set('slot')(s)} /></View>
                ))}
              </View>
              <Input label="Service address" icon="location-outline" value={form.address} onChangeText={set('address')} placeholder="House no, street, area" multiline error={error} />
              <Input label="Describe the issue (optional)" icon="chatbubble-outline" value={form.notes} onChangeText={set('notes')} placeholder="e.g. Water tastes salty" multiline />
            </ScrollView>
            <View style={{ paddingHorizontal: space.gutter, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
              <Button title="Confirm booking" iconRight="checkmark" onPress={submit} loading={busy} />
            </View>
          </View>
        </View>
        </KeyboardView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: radius.xl, padding: 20, overflow: 'hidden' },
  ring: { position: 'absolute', right: -50, top: -50, width: 190, height: 190, borderRadius: 95, backgroundColor: 'rgba(255,255,255,0.08)' },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  type: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: 12, minHeight: 66 },
  typeIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { flexShrink: 1, maxHeight: '90%', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10 },
  grabber: { width: 44, height: 5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  close: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 },
  day: { width: 62, height: 72, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
});
