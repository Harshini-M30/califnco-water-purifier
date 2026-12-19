import { useState } from 'react';
import { Alert, Animated, ScrollView, View } from 'react-native';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import { AppText, Badge, Button, Card, Chip, EmptyState, FadeIn, Input, ListSkeleton, Row, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useAllDocs } from '../../lib/hooks';
import { useScreenScroll } from '../../lib/scroll';
import { space } from '../../constants/theme';
import { formatDate, titleCase } from '../../lib/format';

const NEXT = { requested: 'assigned', assigned: 'in_progress', in_progress: 'completed' };

export default function AdminService() {
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll();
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

  if (loading) {
    return (
      <Screen>
        <View style={{ paddingTop: headerHeight, paddingHorizontal: space.gutter }}><ListSkeleton /></View>
        <LargeHeader title="Service desk" subtitle="Assign technicians and update visits" scrollY={scrollY} />
      </Screen>
    );
  }
  const list = data.filter((b) => (filter === 'open' ? !['completed', 'cancelled'].includes(b.status) : filter === 'all' || b.status === filter));

  return (
    <Screen>
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={list}
        keyExtractor={(b) => b.id}
        contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 16, flexGrow: 1 }}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter }}>
            {['open', 'completed', 'all'].map((f) => <Chip key={f} label={titleCase(f)} active={filter === f} onPress={() => setFilter(f)} />)}
          </ScrollView>
        }
        ListEmptyComponent={<EmptyState icon="construct-outline" title="No service requests" />}
        renderItem={({ item: b, index }) => (
          <FadeIn delay={Math.min(index, 6) * 50}>
            <Card style={{ marginBottom: space.gap }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <AppText variant="h3">{b.serviceType}</AppText>
                <Badge status={b.status} />
              </Row>
              <AppText variant="small" muted style={{ marginTop: 4 }}>{b.userName}, {b.phone}</AppText>
              <AppText variant="small" muted>{b.date}, {b.slot}</AppText>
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
      <LargeHeader title="Service desk" subtitle="Assign technicians and update visits" scrollY={scrollY} />
    </Screen>
  );
}
