import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import TabBar from '../../components/TabBar';
import { Loader } from '../../components/ui';

export default function ShopLayout() {
  const { user, profile, loading } = useAuth();
  const { count } = useCart();

  // Opened directly (e.g. from a notification): wait for the saved session before deciding.
  if (loading || (user && !profile)) return <Loader />;
  if (!user) return <Redirect href="/login" />;
  if (profile?.role === 'admin') return <Redirect href="/admin" />;
  if (profile?.role === 'dealer' && profile.dealerStatus !== 'approved') return <Redirect href="/dealer-pending" />;
  const isDealer = profile?.role === 'dealer';

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'shift' }}>
      <Tabs.Screen name="index" options={{ title: isDealer ? 'Wholesale' : 'Shop', tabIcon: 'water' }} />
      <Tabs.Screen
        name="cart"
        options={{ title: 'Cart', tabIcon: 'cart', tabBarBadge: count ? count : undefined }}
      />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabIcon: 'receipt' }} />
      <Tabs.Screen name="service" options={{ title: 'Service', tabIcon: 'construct' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabIcon: 'person-circle' }} />
    </Tabs>
  );
}
