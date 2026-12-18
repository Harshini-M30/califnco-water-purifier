import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { AppText, Badge, Button, Card, Chip, EmptyState, FadeIn, Input, Row, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useMyDocs } from '../../lib/hooks';
import { formatDate } from '../../lib/format';
import { SERVICE_TYPES, TIME_SLOTS } from '../../constants/theme';

const nextDays = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i + 1);
    return d;
  });

export default function Service() {
  const { colors } = useTheme();
  const { profile } = useAuth();
  const { data: bookings } = useMyDocs('serviceBookings');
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

  const submit = async () => {
    if (!form.address.trim()) return Alert.alert('Address', 'Enter the service address.');
    setBusy(true);
    try {
      await api.bookService({ ...form, date: form.date.toISOString().slice(0, 10) });
      setOpen(false);
      Alert.alert('Booked!', 'Our technician will confirm your visit shortly.');
    } catch (e) {
      Alert.alert('Booking failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40, flexGrow: 1 }}>
        <Card style={{ backgroundColor: colors.primary, borderColor: colors.primary }}>
          <Row>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" style={{ color: '#fff' }}>Doorstep service</AppText>
              <AppText variant="small" style={{ color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
                Installation, repair, filter change & AMC by certified technicians.
              </AppText>
            </View>
            <Ionicons name="construct" size={40} color="rgba(255,255,255,0.9)" />
          </Row>
          <Button title="Book a Service" variant="accent" icon="calendar" style={{ marginTop: 14 }} onPress={() => setOpen(true)} />
        </Card>

        <AppText variant="h3" style={{ marginTop: 20, marginBottom: 10 }}>My service requests</AppText>
        {bookings.length === 0 ? (
          <EmptyState icon="construct-outline" title="No service requests" subtitle="Book a visit and track it here." />
        ) : (
          bookings.map((b, i) => (
            <FadeIn key={b.id} delay={i * 40}>
              <Card style={{ marginBottom: 10 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <AppText variant="label">{b.serviceType}</AppText>
                  <Badge status={b.status} />
                </Row>
                {!!b.productName && <AppText variant="small" muted style={{ marginTop: 4 }}>{b.productName}</AppText>}
                <Row style={{ marginTop: 8 }}>
                  <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                  <AppText variant="small" muted style={{ marginLeft: 6 }}>{b.date} · {b.slot}</AppText>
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
      </ScrollView>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={[styles.sheetWrap, { backgroundColor: colors.overlay }]}>
          <View style={[styles.sheet, { backgroundColor: colors.background }]}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <AppText variant="h2">Book a service</AppText>
              <Ionicons name="close" size={26} color={colors.text} onPress={() => setOpen(false)} />
            </Row>
            <ScrollView keyboardShouldPersistTaps="handled">
              <AppText variant="label" muted style={{ marginBottom: 8 }}>Service type</AppText>
              <View style={styles.wrap}>
                {SERVICE_TYPES.map((t) => (
                  <View key={t} style={{ marginBottom: 8 }}><Chip label={t} active={form.serviceType === t} onPress={() => set('serviceType')(t)} /></View>
                ))}
              </View>
              <Input label="Product / model (optional)" icon="water-outline" value={form.productName} onChangeText={set('productName')} placeholder="e.g. AquaPure RO+UV 8L" />
              <AppText variant="label" muted style={{ marginBottom: 8 }}>Preferred date</AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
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
              <AppText variant="label" muted style={{ marginBottom: 8 }}>Time slot</AppText>
              <View style={[styles.wrap, { marginBottom: 6 }]}>
                {TIME_SLOTS.map((s) => (
                  <View key={s} style={{ marginBottom: 8 }}><Chip label={s} active={form.slot === s} onPress={() => set('slot')(s)} /></View>
                ))}
              </View>
              <Input label="Service address" icon="location-outline" value={form.address} onChangeText={set('address')} placeholder="House no, street, area" multiline />
              <Input label="Describe the issue (optional)" icon="chatbubble-outline" value={form.notes} onChangeText={set('notes')} placeholder="e.g. Water tastes salty" multiline />
              <Button title="Confirm Booking" icon="checkmark-circle" onPress={submit} loading={busy} style={{ marginBottom: 20 }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  sheetWrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  day: { width: 58, height: 66, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginRight: 8 },
});
