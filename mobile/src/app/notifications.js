import { useEffect } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useMyDocs } from '../lib/hooks';
import { useTheme } from '../context/ThemeContext';
import { AppText, Card, EmptyState, FadeIn, ListSkeleton, Row, Screen } from '../components/ui';
import { formatDate } from '../lib/format';
import { space } from '../constants/theme';

const ICONS = { order: 'receipt', payment: 'card', service: 'construct', dealer: 'storefront' };

export default function Notifications() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading } = useMyDocs('notifications');

  // Mark everything as read when the screen opens.
  useEffect(() => {
    data.filter((n) => !n.read).forEach((n) => updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {}));
  }, [data]);

  if (loading) return <Screen style={{ padding: space.gutter }}><ListSkeleton height={88} /></Screen>;
  return (
    <Screen>
      <FlatList
        data={data}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: space.gutter, paddingBottom: insets.bottom + 16, flexGrow: 1 }}
        ListEmptyComponent={<EmptyState icon="notifications-off-outline" title="No notifications yet" subtitle="Order and service updates will show here." />}
        renderItem={({ item: n, index }) => (
          <FadeIn from="right" delay={Math.min(index, 8) * 40}>
            <Card
              style={[{ marginBottom: 10, padding: 14 }, !n.read && { backgroundColor: colors.primarySoft, borderColor: colors.primary }]}
              onPress={n.orderId ? () => router.push(`/order/${n.orderId}`) : undefined}
            >
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: n.read ? colors.primarySoft : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ICONS[n.type] || 'notifications'} size={20} color={colors.primary} />
                </View>
                <Row style={{ flex: 1, marginLeft: 12, flexDirection: 'column', alignItems: 'flex-start' }}>
                  <AppText variant="label">{n.title}</AppText>
                  <AppText variant="small" muted style={{ marginTop: 2 }}>{n.body}</AppText>
                  <AppText variant="small" muted style={{ marginTop: 4, fontSize: 11 }}>{formatDate(n.createdAt)}</AppText>
                </Row>
              </Row>
            </Card>
          </FadeIn>
        )}
      />
    </Screen>
  );
}
