import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import TabBar from '../../components/TabBar';
import { Loader } from '../../components/ui';

export default function AdminLayout() {
  const { user, profile, loading } = useAuth();
  // Opened directly (e.g. from a notification): wait for the saved session before deciding.
  if (loading || (user && !profile)) return <Loader />;
  if (!user) return <Redirect href="/login" />;
  if (profile && profile.role !== 'admin') return <Redirect href="/" />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'shift' }}>
      <Tabs.Screen name="index" options={{ title: 'Orders', tabIcon: 'receipt' }} />
      <Tabs.Screen name="dealers" options={{ title: 'Dealers', tabIcon: 'storefront' }} />
      <Tabs.Screen name="service" options={{ title: 'Service', tabIcon: 'construct' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabIcon: 'person-circle' }} />
    </Tabs>
  );
}
