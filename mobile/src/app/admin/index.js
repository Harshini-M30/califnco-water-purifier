import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '../../context/ThemeContext';
import OrderCard from '../../components/OrderCard';
import { AppText, Card, Chip, EmptyState, Loader, Screen } from '../../components/ui';
import { useAllDocs } from '../../lib/hooks';
import { formatINR, titleCase } from '../../lib/format';

const FILTERS = ['all', 'placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'unpaid'];

export default function AdminOrders() {
  const { colors } = useTheme();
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

  if (loading) return <Loader />;
  const stat = (label, value, color) => (
    <Card style={{ flex: 1, padding: 12 }}>
      <AppText variant="small" muted>{label}</AppText>
      <AppText variant="h3" style={{ color, marginTop: 2 }}>{value}</AppText>
    </Card>
  );

  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, flexGrow: 1 }}
        ListHeaderComponent={
          <View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {stat('Revenue', formatINR(stats.revenue), colors.success)}
              {stat('Paid orders', stats.paid, colors.primary)}
              {stat('To process', stats.pending, colors.warning)}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
              {FILTERS.map((f) => <Chip key={f} label={titleCase(f)} active={filter === f} onPress={() => setFilter(f)} />)}
            </ScrollView>
          </View>
        }
        renderItem={({ item, index }) => (
          <OrderCard order={item} index={index} showCustomer onPress={() => router.push(`/order/${item.id}`)} />
        )}
        ListEmptyComponent={<EmptyState icon="receipt-outline" title="No orders" />}
      />
    </Screen>
  );
}
