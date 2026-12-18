import { useEffect } from 'react';
import { FlatList } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useMyDocs } from '../lib/hooks';
import { useTheme } from '../context/ThemeContext';
import { AppText, Card, EmptyState, FadeIn, Loader, Row, Screen } from '../components/ui';
import { formatDate } from '../lib/format';

const ICONS = { order: 'receipt', payment: 'card', service: 'construct', dealer: 'storefront' };

export default function Notifications() {
  const { colors } = useTheme();
  const { data, loading } = useMyDocs('notifications');

  // Mark everything as read when the screen opens.
  useEffect(() => {
    data.filter((n) => !n.read).forEach((n) => updateDoc(doc(db, 'notifications', n.id), { read: true }).catch(() => {}));
  }, [data]);

  if (loading) return <Loader />;
  return (
    <Screen>
      <FlatList
        data={data}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ padding: 14, flexGrow: 1 }}
        ListEmptyComponent={<EmptyState icon="notifications-off-outline" title="No notifications yet" />}
        renderItem={({ item: n, index }) => (
          <FadeIn delay={Math.min(index, 8) * 30}>
            <Card
              style={{ marginBottom: 8, padding: 12, borderLeftWidth: n.read ? 1 : 4, borderLeftColor: n.read ? colors.border : colors.primary }}
              onPress={() => n.orderId && router.push(`/order/${n.orderId}`)}
            >
              <Row style={{ alignItems: 'flex-start' }}>
                <Ionicons name={ICONS[n.type] || 'notifications'} size={20} color={colors.primary} style={{ marginTop: 2 }} />
                <Row style={{ flex: 1, marginLeft: 10, flexDirection: 'column', alignItems: 'flex-start' }}>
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
