import { useState } from 'react';
import { Alert, FlatList, ScrollView } from 'react-native';
import { AppText, Badge, Button, Card, Chip, EmptyState, FadeIn, Input, Loader, Row, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useAllDocs } from '../../lib/hooks';
import { formatDate, titleCase } from '../../lib/format';

const NEXT = { requested: 'assigned', assigned: 'in_progress', in_progress: 'completed' };

export default function AdminService() {
  const { data, loading } = useAllDocs('serviceBookings');
  const [filter, setFilter] = useState('open');
  const [tech, setTech] = useState({});
  const [busy, setBusy] = useState(null);

  const advance = async (b) => {
    const next = NEXT[b.status];
    const technician = tech[b.id] || b.technician;
    if (next === 'assigned' && !technician) return Alert.alert('Technician', 'Enter a technician name first.');
    setBusy(b.id);
    try {
      await api.updateService(b.id, next, technician);
    } catch (e) {
      Alert.alert('Failed', e.message);
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <Loader />;
  const list = data.filter((b) => (filter === 'open' ? !['completed', 'cancelled'].includes(b.status) : filter === 'all' || b.status === filter));

  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ padding: 14, flexGrow: 1 }}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {['open', 'completed', 'all'].map((f) => <Chip key={f} label={titleCase(f)} active={filter === f} onPress={() => setFilter(f)} />)}
          </ScrollView>
        }
        ListEmptyComponent={<EmptyState icon="construct-outline" title="No service requests" />}
        renderItem={({ item: b, index }) => (
          <FadeIn delay={index * 40}>
            <Card style={{ marginBottom: 10 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <AppText variant="h3">{b.serviceType}</AppText>
                <Badge status={b.status} />
              </Row>
              <AppText variant="small" muted style={{ marginTop: 4 }}>{b.userName} · {b.phone}</AppText>
              <AppText variant="small" muted>{b.date} · {b.slot}</AppText>
              <AppText variant="small" muted numberOfLines={2}>{b.address}</AppText>
              {!!b.notes && <AppText variant="small" style={{ marginTop: 4 }}>“{b.notes}”</AppText>}
              <AppText variant="small" muted style={{ marginTop: 4 }}>Requested {formatDate(b.createdAt)}</AppText>
              {b.status === 'requested' && (
                <Input
                  style={{ marginTop: 10, marginBottom: 0 }}
                  placeholder="Technician name"
                  icon="person-outline"
                  value={tech[b.id] || ''}
                  onChangeText={(v) => setTech((t) => ({ ...t, [b.id]: v }))}
                />
              )}
              {!!b.technician && <AppText variant="small" style={{ marginTop: 6 }}>Technician: {b.technician}</AppText>}
              {NEXT[b.status] && (
                <Button small style={{ marginTop: 10 }} title={`Mark ${titleCase(NEXT[b.status])}`} loading={busy === b.id} onPress={() => advance(b)} />
              )}
            </Card>
          </FadeIn>
        )}
      />
    </Screen>
  );
}
