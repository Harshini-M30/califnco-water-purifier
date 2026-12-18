import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useTheme } from '../../context/ThemeContext';
import { fonts, shadow } from '../../constants/theme';

export default function ShopLayout() {
  const { user, profile } = useAuth();
  const { count } = useCart();
  const { colors } = useTheme();

  if (!user) return <Redirect href="/login" />;
  if (profile?.role === 'admin') return <Redirect href="/admin" />;
  if (profile?.role === 'dealer' && profile.dealerStatus !== 'approved') return <Redirect href="/dealer-pending" />;
  const isDealer = profile?.role === 'dealer';

  const icon = (name) => ({ color, size, focused }) => (
    <Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} />
  );

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 66, paddingBottom: 10, paddingTop: 6, ...shadow(colors.shadow, 2) },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: fonts.extrabold, fontSize: 20 },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 11 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: isDealer ? 'Wholesale' : 'Shop', headerShown: false, tabBarIcon: icon('water') }} />
      <Tabs.Screen
        name="cart"
        options={{ title: 'Cart', tabBarIcon: icon('cart'), tabBarBadge: count ? count : undefined, tabBarBadgeStyle: { backgroundColor: colors.accent } }}
      />
      <Tabs.Screen name="orders" options={{ title: isDealer ? 'Bulk Orders' : 'Orders', tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="service" options={{ title: 'Service', tabBarIcon: icon('construct') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
