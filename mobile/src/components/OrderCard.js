import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { AppText, Badge, Card, FadeIn, Row } from './ui';
import { formatDate, formatINR, titleCase } from '../lib/format';

export default function OrderCard({ order, onPress, index = 0, showCustomer }) {
  const { colors } = useTheme();
  const first = order.items?.[0];
  const more = (order.items?.length || 1) - 1;
  const paid = order.paymentStatus === 'paid';
  return (
    <FadeIn delay={Math.min(index, 6) * 50}>
      <Card onPress={onPress} style={{ marginBottom: 12 }}>
        <Row>
          <View style={[styles.thumb, { borderColor: colors.border }]}>
            {first?.imageUrl ? (
              <Image source={{ uri: first.imageUrl }} style={{ width: '100%', height: '100%' }} contentFit="contain" />
            ) : (
              <Ionicons name="cube-outline" size={30} color="#0E6BE8" />
            )}
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <AppText variant="label" numberOfLines={1}>{first?.name}{more > 0 ? ` +${more} more` : ''}</AppText>
            {showCustomer && <AppText variant="small" numberOfLines={1} style={{ marginTop: 2 }}>{order.userName}, {titleCase(order.role)}</AppText>}
            <AppText variant="small" muted style={{ marginTop: 2 }}>{formatDate(order.createdAt)}</AppText>
          </View>
        </Row>
        <View style={[styles.foot, { borderTopColor: colors.border }]}>
          <View style={{ flex: 1 }}>
            <AppText variant="price">{formatINR(order.total)}</AppText>
            <AppText variant="small" muted numberOfLines={1} style={{ fontSize: 12 }}>{order.orderNumber}</AppText>
          </View>
          {order.isBulk && <View style={{ marginRight: 6 }}><Badge status="assigned" label="Bulk" /></View>}
          <Badge status={paid ? order.orderStatus : order.paymentStatus} label={paid ? undefined : `Payment ${order.paymentStatus}`} />
        </View>
      </Card>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 58, height: 58, borderRadius: 14, borderWidth: 1, padding: 4, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  foot: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, marginTop: 14, paddingTop: 12 },
});
