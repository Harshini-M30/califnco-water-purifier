import { useState } from 'react';
import { Animated, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import LargeHeader, { useLargeHeaderHeight } from '../../components/LargeHeader';
import OrderCard from '../../components/OrderCard';
import { useTabBarSpace } from '../../components/TabBar';
import { Button, Chip, EmptyState, ListSkeleton, Screen } from '../../components/ui';
import { space } from '../../constants/theme';
import { useMyDocs } from '../../lib/hooks';
import { useScreenScroll } from '../../lib/scroll';

const FILTERS = {
  All: () => true,
  Active: (o) => o.paymentStatus === 'paid' && !['delivered', 'cancelled'].includes(o.orderStatus),
  Delivered: (o) => o.orderStatus === 'delivered',
  Unpaid: (o) => o.paymentStatus !== 'paid',
};

export default function Orders() {
  const { profile } = useAuth();
  const { data, loading } = useMyDocs('orders');
  const [filter, setFilter] = useState('All');
  const headerHeight = useLargeHeaderHeight();
  const tabSpace = useTabBarSpace();
  const { scrollY, onScroll } = useScreenScroll();
  const isDealer = profile?.role === 'dealer';
  const list = data.filter(FILTERS[filter]);

  return (
    <Screen>
      {loading ? (
        <View style={{ paddingTop: headerHeight, paddingHorizontal: space.gutter }}><ListSkeleton /></View>
      ) : (
        <Animated.FlatList
          data={list}
          keyExtractor={(o) => `${filter}-${o.id}`}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: headerHeight, paddingHorizontal: space.gutter, paddingBottom: tabSpace + 16, flexGrow: 1 }}
          ListHeaderComponent={
            data.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16, marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter }}>
                {Object.keys(FILTERS).map((f) => <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />)}
              </ScrollView>
            )
          }
          renderItem={({ item, index }) => <OrderCard order={item} index={index} onPress={() => router.push(`/order/${item.id}`)} />}
          ListEmptyComponent={
            data.length ? (
              <EmptyState icon="filter-outline" title={`No ${filter.toLowerCase()} orders`} />
            ) : (
              <EmptyState
                icon="receipt-outline"
                title="No orders yet"
                subtitle={isDealer ? 'Your bulk orders will appear here.' : 'Place your first order and track it here.'}
                action={<Button title="Browse products" iconRight="arrow-forward" onPress={() => router.navigate('/shop')} />}
              />
            )
          }
        />
      )}
      <LargeHeader title={isDealer ? 'Bulk orders' : 'My orders'} subtitle="Updates appear here live" scrollY={scrollY} />
    </Screen>
  );
}
