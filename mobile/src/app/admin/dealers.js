import { useState } from 'react';
import { Alert, Animated, ScrollView, View } from 'react-native';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import { AppText, Badge, Button, Card, Chip, EmptyState, FadeIn, ListSkeleton, Row, Screen } from '../../components/ui';
import { api } from '../../lib/api';
import { useAllDocs } from '../../lib/hooks';
import { useScreenScroll } from '../../lib/scroll';
import { space } from '../../constants/theme';
import { formatDate, titleCase } from '../../lib/format';

export default function AdminDealers() {
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll();
  const { data, loading } = useAllDocs('dealers');
  const [filter, setFilter] = useState('pending');
  const [busy, setBusy] = useState(null);

  const decide = async (d, decision) => {
    setBusy(d.id + decision);
    try {
      await api.decideDealer(d.id, decision);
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
        <LargeHeader title="Dealers" subtitle="Approve or reject applications" scrollY={scrollY} />
      </Screen>
    );
  }
  const list = data.filter((d) => filter === 'all' || d.status === filter);

  return (
    <Screen>
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={list}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 16, flexGrow: 1 }}
        ListHeaderComponent={
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter }}>
            {['pending', 'approved', 'rejected', 'all'].map((f) => (
              <Chip key={f} label={`${titleCase(f)} (${f === 'all' ? data.length : data.filter((d) => d.status === f).length})`} active={filter === f} onPress={() => setFilter(f)} />
            ))}
          </ScrollView>
        }
        ListEmptyComponent={<EmptyState icon="storefront-outline" title={`No ${filter} dealers`} />}
        renderItem={({ item: d, index }) => (
          <FadeIn delay={Math.min(index, 6) * 50}>
            <Card style={{ marginBottom: space.gap }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <AppText variant="h3">{d.businessName}</AppText>
                  <AppText variant="small" muted>{d.name}, {d.city}</AppText>
                </View>
                <Badge status={d.status} />
              </Row>
              <AppText variant="small" muted style={{ marginTop: 6 }}>{d.email}{'\n'}{d.phone}</AppText>
              {!!d.gstin && <AppText variant="small" muted>GSTIN: {d.gstin}</AppText>}
              <AppText variant="small" muted>Applied {formatDate(d.createdAt)}</AppText>
              {d.status === 'pending' && (
                <Row style={{ gap: 10, marginTop: 12 }}>
                  <Button small style={{ flex: 1 }} variant="success" icon="checkmark" title="Approve" loading={busy === d.id + 'approved'} onPress={() => decide(d, 'approved')} />
                  <Button small style={{ flex: 1 }} variant="danger" icon="close" title="Reject" loading={busy === d.id + 'rejected'} onPress={() => decide(d, 'rejected')} />
                </Row>
              )}
            </Card>
          </FadeIn>
        )}
      />
      <LargeHeader title="Dealers" subtitle="Approve or reject applications" scrollY={scrollY} />
    </Screen>
  );
}
