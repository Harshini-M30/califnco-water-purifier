import { FlatList } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import OrderCard from '../../components/OrderCard';
import { Button, EmptyState, Loader, Screen } from '../../components/ui';
import { useMyDocs } from '../../lib/hooks';

export default function Orders() {
  const { profile } = useAuth();
  const { data, loading } = useMyDocs('orders');
  if (loading) return <Loader />;

  return (
    <Screen>
      <FlatList
        data={data}
        keyExtractor={(o) => o.id}
        contentContainerStyle={{ padding: 14, flexGrow: 1 }}
        renderItem={({ item, index }) => (
          <OrderCard order={item} index={index} onPress={() => router.push(`/order/${item.id}`)} />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            subtitle={profile?.role === 'dealer' ? 'Your bulk orders will appear here.' : 'Your orders will appear here.'}
            action={<Button title="Browse products" onPress={() => router.push('/shop')} />}
          />
        }
      />
    </Screen>
  );
}
