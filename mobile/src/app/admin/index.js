import { useMemo, useState } from 'react';
import { Animated, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import OrderCard from '../../components/OrderCard';
import { AppText, Card, Chip, EmptyState, ListSkeleton, Screen } from '../../components/ui';
import { useAllDocs } from '../../lib/hooks';
import { useScreenScroll } from '../../lib/scroll';
import { space } from '../../constants/theme';
import { formatINR, titleCase } from '../../lib/format';

const FILTERS = ['all', 'placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'unpaid'];

export default function AdminOrders() {
  const { colors } = useTheme();
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll();
  const { data, loading } = useAllDocs('orders');
  const [filter, setFilter] = useState('all');

  const stats = useMemo(() => {
    const paid = data.filter((o) => o.paymentStatus === 'paid');
    return {
      revenue: paid.reduce((s, o) => s + (o.total || 0), 0),
      paid: paid.length,
      pending: paid.filter((o) => ['placed', 'confirmed'].includes(o.orderStatus)).length,
    };
  }, [data]);

  const list = data.filter((o) =>
    filter === 'all' ? true : filter === 'unpaid' ? o.paymentStatus !== 'paid' : o.paymentStatus === 'paid' && o.orderStatus === filter,
  );

  if (loading) {
    return (
      <Screen>
        <View style={{ paddingTop: headerHeight, paddingHorizontal: space.gutter }}><ListSkeleton /></View>
        <LargeHeader title="Orders" subtitle="New orders appear here live" scrollY={scrollY} />
      </Screen>
    );
  }
  const stat = (label, value, color) => (
    <Card style={{ flex: 1, padding: 14 }}>
      <AppText variant="small" muted numberOfLines={1}>{label}</AppText>
      <AppText variant="h3" numberOfLines={1} adjustsFontSizeToFit style={{ color, marginTop: 4 }}>{value}</AppText>
    </Card>
  );

  return (
    <Screen>
      <Animated.FlatList
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        data={list}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 16, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {stat('Revenue', formatINR(stats.revenue), colors.success)}
              {stat('Paid orders', stats.paid, colors.primary)}
              {stat('To process', stats.pending, colors.warning)}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 16, marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter }}>
              {FILTERS.map((f) => <Chip key={f} label={titleCase(f)} active={filter === f} onPress={() => setFilter(f)} />)}
            </ScrollView>
          </View>
        }
        renderItem={({ item, index }) => (
          <OrderCard order={item} index={index} showCustomer onPress={() => router.push(`/order/${item.id}`)} />
        )}
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="No orders" />}
      />
      <LargeHeader title="Orders" subtitle="New orders appear here live" scrollY={scrollY} />
    </Screen>
  );
}
