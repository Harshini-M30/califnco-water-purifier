import { View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { AppText, Badge, Card, FadeIn, Row } from './ui';
import { formatDate, formatINR } from '../lib/format';

export default function OrderCard({ order, onPress, index = 0, showCustomer }) {
  const { colors } = useTheme();
  const first = order.items?.[0];
  const more = (order.items?.length || 1) - 1;
  return (
    <FadeIn delay={Math.min(index, 8) * 40}>
      <Card onPress={onPress} style={{ marginBottom: 10, padding: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <AppText variant="label">#{order.orderNumber}</AppText>
          <Row style={{ gap: 6 }}>
            {order.isBulk && <Badge status="assigned" label="Bulk" />}
            <Badge status={order.paymentStatus === 'paid' ? order.orderStatus : order.paymentStatus} label={order.paymentStatus === 'paid' ? undefined : `Payment ${order.paymentStatus}`} />
          </Row>
        </Row>
        <Row style={{ marginTop: 10 }}>
          {first?.imageUrl ? (
            <Image source={{ uri: first.imageUrl }} style={{ width: 52, height: 52, borderRadius: 10, backgroundColor: '#fff' }} contentFit="contain" />
          ) : (
            <Ionicons name="cube-outline" size={40} color={colors.primary} />
          )}
          <View style={{ flex: 1, marginLeft: 12 }}>
            <AppText variant="small" numberOfLines={1}>{first?.name}{more > 0 ? ` +${more} more` : ''}</AppText>
            {showCustomer && <AppText variant="small" muted numberOfLines={1}>{order.userName} · {order.role}</AppText>}
            <AppText variant="small" muted>{formatDate(order.createdAt)}</AppText>
          </View>
          <AppText variant="h3" style={{ color: colors.primary }}>{formatINR(order.total)}</AppText>
        </Row>
      </Card>
    </FadeIn>
  );
}
