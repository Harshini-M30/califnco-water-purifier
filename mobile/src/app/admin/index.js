import { useMemo, useState } from 'react';
import { Animated, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import { useTabBarSpace } from '../../components/TabBar';
import OrderCard from '../../components/OrderCard';
import { AppText, Chip, EmptyState, ListSkeleton, Screen } from '../../components/ui';
import { useAllDocs } from '../../lib/hooks';
import { useScreenScroll } from '../../lib/scroll';
import { radius, shadow, space } from '../../constants/theme';
import { formatINR, titleCase } from '../../lib/format';

const FILTERS = ['all', 'placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'unpaid'];

export default function AdminOrders() {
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
  const stat = (icon, label, value, bg, fg = '#fff') => (
    <View style={[{ flex: 1, padding: 14, borderRadius: radius.lg, backgroundColor: bg }, shadow('#0B2545', 1.5)]}>
      <Ionicons name={icon} size={20} color={fg} />
      <AppText variant="h3" numberOfLines={1} adjustsFontSizeToFit style={{ color: fg, marginTop: 10 }}>{value}</AppText>
      <AppText variant="small" numberOfLines={1} style={{ color: fg, fontSize: 12 }}>{label}</AppText>
    </View>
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
              {stat('wallet', 'Total sales', formatINR(stats.revenue), '#F5B544', '#0B2545')}
              {stat('receipt', 'Paid orders', stats.paid, '#0E6BE8')}
              {stat('time', 'To process', stats.pending, '#0E4DA4')}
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
