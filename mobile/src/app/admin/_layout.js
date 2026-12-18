import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { fonts, shadow } from '../../constants/theme';

export default function AdminLayout() {
  const { user, profile } = useAuth();
  const { colors } = useTheme();
  if (!user) return <Redirect href="/login" />;
  if (profile && profile.role !== 'admin') return <Redirect href="/" />;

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
      <Tabs.Screen name="index" options={{ title: 'Orders', tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="dealers" options={{ title: 'Dealers', tabBarIcon: icon('storefront') }} />
      <Tabs.Screen name="service" options={{ title: 'Service Desk', tabBarIcon: icon('construct') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle') }} />
    </Tabs>
  );
}
